import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import {
  parseDevToolsActivePort,
  SecretFabCookieJar,
  type FabCookieInput,
} from '../core/cookie-parser.js';
import type { HttpResponseSnapshot } from '../core/fab-parser.js';
import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';

export interface CdpCookie {
  readonly name: string;
  readonly value: string;
  readonly domain: string;
}

export interface InPageFetchOptions {
  readonly method?: 'GET' | 'POST';
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly formFields?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
}

export interface BrowserSession {
  navigate(url: string, timeoutMs: number): Promise<Result<void, FabError>>;
  fetchInPage(path: string, options?: InPageFetchOptions): Promise<Result<HttpResponseSnapshot, FabError>>;
  getCookies(urls: readonly string[]): Promise<Result<readonly CdpCookie[], FabError>>;
  setCookies(cookies: SecretFabCookieJar): Promise<Result<void, FabError>>;
  getPageInfo(): Promise<Result<{ readonly url: string; readonly title: string }, FabError>>;
  isAlive(): boolean;
  close(): Promise<void>;
}

export interface LaunchBrowserOptions {
  readonly executablePath: string;
  readonly profileDir: string;
  readonly visible: boolean;
  readonly startupTimeoutMs?: number;
  readonly initialUrl?: string;
}

export interface CleanLoginBrowserOptions {
  readonly executablePath: string;
  readonly profileDir: string;
  readonly initialUrl: string;
  readonly timeoutMs: number;
}

// Launches an uninstrumented browser (no --remote-debugging-port, no CDP) so Epic SSO login passes cleanly.
export async function launchCleanBrowserUntilClosed(
  options: CleanLoginBrowserOptions,
): Promise<Result<void, FabError>> {
  try {
    mkdirSync(options.profileDir, { recursive: true });
  } catch (error) {
    return err({
      kind: 'io_error',
      message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`,
    });
  }

  const child = spawn(
    options.executablePath,
    [
      `--user-data-dir=${options.profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      options.initialUrl,
    ],
    {
      stdio: 'ignore',
      windowsHide: false,
    },
  );

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Ignore cleanup errors.
      }
      resolve(
        err({
          kind: 'browser_timeout',
          message: `Timed out waiting for login browser window to close after ${Math.round(options.timeoutMs / 1000)}s.`,
        }),
      );
    }, options.timeoutMs);

    child.once('error', (error) => {
      clearTimeout(timer);
      resolve(
        err({
          kind: 'browser_unavailable',
          message: `Failed to launch browser for login: ${error.message}`,
        }),
      );
    });

    child.once('exit', () => {
      clearTimeout(timer);
      resolve(ok(undefined));
    });
  });
}

interface PendingCall {
  readonly resolve: (value: unknown) => void;
  readonly reject: (reason: Error) => void;
  readonly timer: NodeJS.Timeout;
}

class RawCdpConnection {
  readonly #ws: WebSocket;
  readonly #pending = new Map<number, PendingCall>();
  readonly #eventListeners = new Map<string, Set<(params: Record<string, unknown>) => void>>();
  #nextId = 1;
  #closed = false;

  private constructor(ws: WebSocket) {
    this.#ws = ws;
    ws.on('message', (data) => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return;
      }

      if (typeof parsed.id === 'number') {
        const entry = this.#pending.get(parsed.id);
        if (!entry) return;
        this.#pending.delete(parsed.id);
        clearTimeout(entry.timer);
        if (parsed.error && typeof parsed.error === 'object') {
          const msg = (parsed.error as { message?: unknown }).message;
          entry.reject(new Error(typeof msg === 'string' ? msg : 'CDP command failed'));
        } else {
          entry.resolve(parsed.result ?? {});
        }
        return;
      }

      if (typeof parsed.method === 'string') {
        const listeners = this.#eventListeners.get(parsed.method);
        if (listeners) {
          const params = (parsed.params ?? {}) as Record<string, unknown>;
          for (const listener of listeners) {
            listener(params);
          }
        }
      }
    });

    ws.on('close', () => {
      this.#closed = true;
      for (const [, pending] of this.#pending) {
        clearTimeout(pending.timer);
        pending.reject(new Error('CDP WebSocket closed'));
      }
      this.#pending.clear();
    });
  }

  static connect(wsUrl: string, timeoutMs: number): Promise<RawCdpConnection> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timer = setTimeout(() => {
        ws.terminate();
        reject(new Error(`Timed out connecting to browser DevTools endpoint after ${timeoutMs}ms`));
      }, timeoutMs);

      ws.once('open', () => {
        clearTimeout(timer);
        resolve(new RawCdpConnection(ws));
      });

      ws.once('error', (error) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      });
    });
  }

  isOpen(): boolean {
    return !this.#closed && this.#ws.readyState === WebSocket.OPEN;
  }

  send<T = Record<string, unknown>>(
    method: string,
    params: Record<string, unknown> = {},
    timeoutMs = 30_000,
    sessionId?: string,
  ): Promise<T> {
    if (!this.isOpen()) {
      return Promise.reject(new Error('Browser DevTools socket is closed'));
    }
    const id = this.#nextId++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP call "${method}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      this.#pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
        timer,
      });

      const payload: Record<string, unknown> = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.#ws.send(JSON.stringify(payload));
    });
  }

  waitForEvent(
    eventName: string,
    predicate: (params: Record<string, unknown>) => boolean,
    timeoutMs: number,
  ): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const listener = (params: Record<string, unknown>) => {
        if (!predicate(params)) return;
        cleanup();
        resolve(params);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(`Timed out waiting for CDP event "${eventName}"`));
      }, timeoutMs);
      const cleanup = () => {
        clearTimeout(timer);
        this.#eventListeners.get(eventName)?.delete(listener);
      };

      let set = this.#eventListeners.get(eventName);
      if (!set) {
        set = new Set();
        this.#eventListeners.set(eventName, set);
      }
      set.add(listener);
    });
  }

  close(): void {
    this.#closed = true;
    if (this.#ws.readyState === WebSocket.OPEN || this.#ws.readyState === WebSocket.CONNECTING) {
      this.#ws.close();
    }
  }
}

export function readProfileDevToolsWsUrl(profileDir: string, minMtimeMs = 0): string | null {
  try {
    const portFile = join(profileDir, 'DevToolsActivePort');
    if (!existsSync(portFile)) return null;
    if (minMtimeMs > 0 && statSync(portFile).mtimeMs < minMtimeMs) return null;
    const parsed = parseDevToolsActivePort(readFileSync(portFile, 'utf8'));
    return parsed.ok ? parsed.value : null;
  } catch {
    return null;
  }
}

export async function waitForProfileLockClear(profileDir: string, maxWaitMs = 2_000): Promise<boolean> {
  const lockPath = join(profileDir, 'lockfile');
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (!existsSync(lockPath)) return true;
    try {
      rmSync(lockPath, { force: true });
      return true;
    } catch {
      // Lockfile is still held by a shutting-down browser process.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return !existsSync(lockPath);
}

async function closeStaleProfileBrowserIfPresent(profileDir: string): Promise<void> {
  const wsUrl = readProfileDevToolsWsUrl(profileDir, 0);
  if (wsUrl) {
    let conn: RawCdpConnection | null = null;
    try {
      conn = await RawCdpConnection.connect(wsUrl, 1_200);
      await conn.send('Browser.close', {}, 1_500);
      conn.close();
      await waitForProfileLockClear(profileDir, 1_200);
    } catch {
      try {
        conn?.close();
      } catch {
        // Ignore stale endpoint cleanup failure.
      }
    }
  }
  try {
    rmSync(join(profileDir, 'DevToolsActivePort'), { force: true });
  } catch {
    // Ignore stale DevToolsActivePort cleanup error.
  }
}

export function waitForDevToolsEndpoint(
  child: ChildProcess,
  profileDir: string,
  timeoutMs: number,
  launchStartedMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let stderrBuffer = '';
    let settled = false;
    let exitGraceTimer: NodeJS.Timeout | null = null;

    const finishResolve = (wsUrl: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(wsUrl);
    };

    const finishReject = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const timer = setTimeout(() => {
      finishReject(new Error(`Timed out waiting for Chrome/Edge DevTools startup (${timeoutMs}ms).`));
    }, timeoutMs);

    const pollTimer = setInterval(() => {
      const wsUrl = readProfileDevToolsWsUrl(profileDir, launchStartedMs);
      if (wsUrl) finishResolve(wsUrl);
    }, 100);

    const onStderr = (chunk: Buffer) => {
      stderrBuffer += chunk.toString('utf8');
      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuffer);
      if (match?.[1]) {
        finishResolve(match[1]);
      }
    };

    const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
      const wsUrl = readProfileDevToolsWsUrl(profileDir, launchStartedMs);
      if (wsUrl) {
        finishResolve(wsUrl);
        return;
      }

      // Windows Microsoft Edge stub launchers exit 0 early while the real process writes DevToolsActivePort.
      if (code === 0 && signal === null) {
        if (!exitGraceTimer) {
          exitGraceTimer = setTimeout(() => {
            const tail = stderrBuffer.trim().slice(-400);
            finishReject(
              new Error(
                `Browser exited before DevTools became ready (code=0, signal=null). ${tail}`,
              ),
            );
          }, Math.min(timeoutMs, 10_000));
        }
        return;
      }

      const tail = stderrBuffer.trim().slice(-400);
      finishReject(
        new Error(
          `Browser exited before DevTools became ready (code=${String(code)}, signal=${String(signal)}). ${tail}`,
        ),
      );
    };

    const onError = (error: Error) => {
      finishReject(error);
    };

    const cleanup = () => {
      clearTimeout(timer);
      clearInterval(pollTimer);
      if (exitGraceTimer) clearTimeout(exitGraceTimer);
      child.stderr?.off('data', onStderr);
      child.off('exit', onExit);
      child.off('error', onError);
    };

    child.stderr?.on('data', onStderr);
    child.once('exit', onExit);
    child.once('error', onError);
  });
}

export class CdpBrowserSession implements BrowserSession {
  readonly #child: ChildProcess;
  readonly #conn: RawCdpConnection;
  readonly #pageSessionId: string;
  readonly #profileDir: string;
  #exited = false;
  #launcherDetached = false;

  private constructor(
    child: ChildProcess,
    conn: RawCdpConnection,
    pageSessionId: string,
    profileDir: string,
  ) {
    this.#child = child;
    this.#conn = conn;
    this.#pageSessionId = pageSessionId;
    this.#profileDir = profileDir;
    this.#exited = child.exitCode !== null || child.signalCode !== null;
    this.#launcherDetached = child.exitCode === 0 && child.signalCode === null;
    child.once('exit', (code, signal) => {
      this.#exited = true;
      if (code === 0 && signal === null) {
        this.#launcherDetached = true;
      }
    });
  }

  static async launch(options: LaunchBrowserOptions): Promise<Result<CdpBrowserSession, FabError>> {
    try {
      mkdirSync(options.profileDir, { recursive: true });
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`,
      });
    }

    await closeStaleProfileBrowserIfPresent(options.profileDir);
    const launchStartedMs = Date.now() - 1_500;

    const args = [
      '--remote-debugging-port=0',
      `--user-data-dir=${options.profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-default-apps',
      '--disable-sync',
      '--disable-background-networking',
      '--window-size=1280,900',
    ];

    if (process.platform === 'win32' && /msedge(\.exe)?$/i.test(options.executablePath)) {
      args.push('--edge-skip-compat-layer-relaunch');
    }

    if (!options.visible) {
      args.push('--headless=new');
    }

    args.push(options.initialUrl ?? 'about:blank');

    const child = spawn(options.executablePath, args, {
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: !options.visible,
    });

    const startupTimeoutMs = options.startupTimeoutMs ?? 20_000;
    let conn: RawCdpConnection | null = null;

    try {
      const browserWsUrl = await waitForDevToolsEndpoint(
        child,
        options.profileDir,
        startupTimeoutMs,
        launchStartedMs,
      );
      conn = await RawCdpConnection.connect(browserWsUrl, startupTimeoutMs);

      const targetsResp = await conn.send<{
        targetInfos?: Array<{ targetId: string; type: string; url: string }>;
      }>('Target.getTargets', {}, 10_000);

      let pageTargetId = targetsResp.targetInfos?.find((t) => t.type === 'page')?.targetId;
      if (!pageTargetId) {
        const created = await conn.send<{ targetId: string }>(
          'Target.createTarget',
          { url: options.initialUrl ?? 'about:blank' },
          10_000,
        );
        pageTargetId = created.targetId;
      }

      const attached = await conn.send<{ sessionId: string }>(
        'Target.attachToTarget',
        { targetId: pageTargetId, flatten: true },
        10_000,
      );

      await conn.send('Page.enable', {}, 10_000, attached.sessionId);
      await conn.send('Runtime.enable', {}, 10_000, attached.sessionId);
      await conn.send('Network.enable', {}, 10_000, attached.sessionId);

      return ok(new CdpBrowserSession(child, conn, attached.sessionId, options.profileDir));
    } catch (error) {
      if (conn?.isOpen()) {
        try {
          await conn.send('Browser.close', {}, 1_500);
        } catch {
          // Best-effort graceful browser shutdown on half-open launch error.
        }
        try {
          conn.close();
        } catch {
          // Ignore close error.
        }
      }
      try {
        child.kill();
      } catch {
        // Best-effort cleanup if startup failed midway.
      }
      return err({
        kind: 'browser_unavailable',
        message: `Failed to start browser session: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  isAlive(): boolean {
    return (!this.#exited || this.#launcherDetached) && this.#conn.isOpen();
  }

  async navigate(url: string, timeoutMs: number): Promise<Result<void, FabError>> {
    if (!this.isAlive()) {
      return err({ kind: 'browser_unavailable', message: 'Browser session is no longer running.' });
    }
    try {
      const loadPromise = this.#conn
        .waitForEvent('Page.loadEventFired', () => true, timeoutMs)
        .catch(() => undefined);
      await this.#conn.send('Page.navigate', { url }, timeoutMs, this.#pageSessionId);
      await loadPromise;
      return ok(undefined);
    } catch (error) {
      return err({
        kind: 'browser_timeout',
        message: `Navigation to ${url} failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async getPageInfo(): Promise<Result<{ readonly url: string; readonly title: string }, FabError>> {
    if (!this.isAlive()) {
      return err({ kind: 'browser_unavailable', message: 'Browser session is no longer running.' });
    }
    try {
      const evaluated = await this.#conn.send<{
        result?: { value?: { url?: string; title?: string } };
      }>(
        'Runtime.evaluate',
        {
          expression: '({ url: location.href, title: document.title })',
          returnByValue: true,
        },
        10_000,
        this.#pageSessionId,
      );
      return ok({
        url: evaluated.result?.value?.url ?? '',
        title: evaluated.result?.value?.title ?? '',
      });
    } catch (error) {
      return err({
        kind: 'browser_timeout',
        message: `Failed to inspect page state: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async getCookies(urls: readonly string[]): Promise<Result<readonly CdpCookie[], FabError>> {
    if (!this.isAlive()) {
      return err({ kind: 'browser_unavailable', message: 'Browser session is no longer running.' });
    }
    try {
      const resp = await this.#conn.send<{
        cookies?: Array<{ name: string; value: string; domain: string }>;
      }>('Network.getCookies', { urls: [...urls] }, 10_000, this.#pageSessionId);
      return ok(
        (resp.cookies ?? []).map((c) => ({
          name: c.name,
          value: c.value,
          domain: c.domain,
        })),
      );
    } catch (error) {
      return err({
        kind: 'network_error',
        message: `Failed to read session cookies: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async setCookies(jar: SecretFabCookieJar): Promise<Result<void, FabError>> {
    if (!this.isAlive()) {
      return err({ kind: 'browser_unavailable', message: 'Browser session is no longer running.' });
    }
    try {
      await this.#conn.send(
        'Network.setCookies',
        {
          cookies: jar.toCdpParams().map((c) => ({
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path,
            secure: c.secure,
            httpOnly: c.httpOnly,
            sameSite: c.sameSite,
            expires: c.expires,
          })),
        },
        10_000,
        this.#pageSessionId,
      );
      return ok(undefined);
    } catch (error) {
      return err({
        kind: 'network_error',
        message: `Failed to write synced Fab cookies into isolated profile: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async fetchInPage(
    path: string,
    options: InPageFetchOptions = {},
  ): Promise<Result<HttpResponseSnapshot, FabError>> {
    if (!this.isAlive()) {
      return err({ kind: 'browser_unavailable', message: 'Browser session is no longer running.' });
    }

    const timeoutMs = options.timeoutMs ?? 30_000;
    const spec = JSON.stringify({
      path,
      method: options.method ?? 'GET',
      headers: options.headers ?? {},
      body: options.body,
      formFields: options.formFields,
    });

    const expression = `(async () => {
      const spec = ${spec};
      const init = {
        method: spec.method,
        credentials: 'include',
        headers: Object.assign({ 'Accept': 'application/json' }, spec.headers),
      };
      if (spec.formFields) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(spec.formFields)) {
          fd.append(k, v);
        }
        init.body = fd;
      } else if (spec.body !== undefined) {
        init.body = spec.body;
      }
      const resp = await fetch(spec.path, init);
      const bodyText = await resp.text();
      return {
        status: resp.status,
        contentType: resp.headers.get('content-type') || '',
        retryAfterHeader: resp.headers.get('retry-after') || undefined,
        bodyText,
      };
    })()`;

    try {
      const evaluated = await this.#conn.send<{
        result?: { value?: HttpResponseSnapshot };
        exceptionDetails?: { text?: string; exception?: { description?: string } };
      }>(
        'Runtime.evaluate',
        {
          expression,
          awaitPromise: true,
          returnByValue: true,
        },
        timeoutMs,
        this.#pageSessionId,
      );

      if (evaluated.exceptionDetails) {
        const reason =
          evaluated.exceptionDetails.exception?.description ??
          evaluated.exceptionDetails.text ??
          'In-page fetch rejected';
        return err({ kind: 'network_error', message: `In-page request to ${path} failed: ${reason}` });
      }

      const value = evaluated.result?.value;
      if (!value || typeof value.status !== 'number') {
        return err({ kind: 'network_error', message: `In-page request to ${path} returned an empty response.` });
      }

      return ok(value);
    } catch (error) {
      return err({
        kind: 'browser_timeout',
        message: `In-page request to ${path} timed out or failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async close(): Promise<void> {
    if (this.#conn.isOpen()) {
      try {
        await this.#conn.send('Browser.close', {}, 3_000);
      } catch {
        // Fall through to process termination.
      }
      this.#conn.close();
    }

    if (!this.#exited) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          try {
            this.#child.kill();
          } catch {
            // Ignore if already terminated.
          }
          resolve();
        }, 2_000);
        this.#child.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }

    if (this.#launcherDetached && this.#profileDir) {
      await waitForProfileLockClear(this.#profileDir, 2_000);
      try {
        rmSync(join(this.#profileDir, 'DevToolsActivePort'), { force: true });
      } catch {
        // Ignore cleanup failure.
      }
    }
  }
}

export function candidateDevToolsActivePortFiles(
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): readonly { readonly browser: string; readonly path: string }[] {
  if (platform === 'win32') {
    const local = env.LOCALAPPDATA ?? join(home, 'AppData', 'Local');
    return [
      { browser: 'Chrome', path: join(local, 'Google', 'Chrome', 'User Data', 'DevToolsActivePort') },
      { browser: 'Edge', path: join(local, 'Microsoft', 'Edge', 'User Data', 'DevToolsActivePort') },
      { browser: 'Brave', path: join(local, 'BraveSoftware', 'Brave-Browser', 'User Data', 'DevToolsActivePort') },
      { browser: 'Chromium', path: join(local, 'Chromium', 'User Data', 'DevToolsActivePort') },
    ];
  }
  if (platform === 'darwin') {
    const base = join(home, 'Library', 'Application Support');
    return [
      { browser: 'Chrome', path: join(base, 'Google', 'Chrome', 'DevToolsActivePort') },
      { browser: 'Edge', path: join(base, 'Microsoft Edge', 'DevToolsActivePort') },
      { browser: 'Brave', path: join(base, 'BraveSoftware', 'Brave-Browser', 'DevToolsActivePort') },
      { browser: 'Chromium', path: join(base, 'Chromium', 'DevToolsActivePort') },
    ];
  }
  const cfg = env.XDG_CONFIG_HOME ?? join(home, '.config');
  return [
    { browser: 'Chrome', path: join(cfg, 'google-chrome', 'DevToolsActivePort') },
    { browser: 'Edge', path: join(cfg, 'microsoft-edge', 'DevToolsActivePort') },
    { browser: 'Brave', path: join(cfg, 'BraveSoftware', 'Brave-Browser', 'DevToolsActivePort') },
    { browser: 'Chromium', path: join(cfg, 'chromium', 'DevToolsActivePort') },
  ];
}

async function resolveCdpWsEndpoint(explicitCdpUrl?: string): Promise<Result<{ readonly browser: string; readonly wsUrl: string }, FabError>> {
  if (explicitCdpUrl && explicitCdpUrl.trim().length > 0) {
    const trimmed = explicitCdpUrl.trim();
    if (trimmed.startsWith('ws://') || trimmed.startsWith('wss://')) {
      return ok({ browser: 'Custom CDP', wsUrl: trimmed });
    }
    try {
      const versionUrl = new URL('/json/version', trimmed).toString();
      const resp = await fetch(versionUrl, { signal: AbortSignal.timeout(5_000) });
      if (!resp.ok) {
        return err({ kind: 'browser_unavailable', message: `CDP discovery at ${versionUrl} returned HTTP ${resp.status}.` });
      }
      const data = (await resp.json()) as { webSocketDebuggerUrl?: string };
      if (!data.webSocketDebuggerUrl) {
        return err({ kind: 'browser_unavailable', message: `CDP discovery at ${versionUrl} did not return webSocketDebuggerUrl.` });
      }
      return ok({ browser: 'Custom CDP', wsUrl: data.webSocketDebuggerUrl });
    } catch (error) {
      return err({
        kind: 'browser_unavailable',
        message: `Could not reach CDP endpoint ${trimmed}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  for (const candidate of candidateDevToolsActivePortFiles()) {
    if (!existsSync(candidate.path)) continue;
    try {
      const content = readFileSync(candidate.path, 'utf8');
      const parsed = parseDevToolsActivePort(content);
      if (parsed.ok) {
        return ok({ browser: candidate.browser, wsUrl: parsed.value });
      }
    } catch {
      // Try next browser candidate.
    }
  }

  return err({
    kind: 'browser_unavailable',
    message:
      'No running Chrome/Edge remote-debugging session was found. Open chrome://inspect/#remote-debugging (or edge://inspect/#remote-debugging) in your already logged-in browser, toggle "Allow remote debugging", and retry.',
  });
}

interface RawCdpCookieEntry {
  name: string;
  value: string;
  domain: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: string;
  expires?: number;
}

function toCookieInputs(raw: readonly RawCdpCookieEntry[]): FabCookieInput[] {
  return raw.map((c) => ({
    name: c.name,
    value: c.value,
    domain: c.domain,
    path: c.path ?? '/',
    secure: Boolean(c.secure),
    httpOnly: Boolean(c.httpOnly),
    sameSite:
      c.sameSite === 'Strict' || c.sameSite === 'Lax' || c.sameSite === 'None'
        ? c.sameSite
        : undefined,
    expires: typeof c.expires === 'number' ? c.expires : undefined,
  }));
}

// Connects briefly to the user's already-running Chrome/Edge (with Chrome's native Allow prompt),
// reads ONLY fab.com cookies, and disconnects immediately.
export async function readFabCookiesFromRunningBrowser(
  options: { readonly cdpUrl?: string; readonly timeoutMs?: number } = {},
): Promise<Result<{ readonly browser: string; readonly cookies: SecretFabCookieJar }, FabError>> {
  const endpoint = await resolveCdpWsEndpoint(options.cdpUrl);
  if (!endpoint.ok) return endpoint;

  const connectTimeoutMs = Math.max(options.timeoutMs ?? 60_000, 15_000);
  let conn: RawCdpConnection;
  try {
    conn = await RawCdpConnection.connect(endpoint.value.wsUrl, connectTimeoutMs);
  } catch (error) {
    return err({
      kind: 'browser_unavailable',
      message: `Could not connect to ${endpoint.value.browser} remote debugging (${error instanceof Error ? error.message : String(error)}). Make sure you clicked "Allow" on the browser's remote debugging confirmation prompt, or toggle chrome://inspect/#remote-debugging off and on again.`,
    });
  }

  try {
    let rawCookies: RawCdpCookieEntry[] = [];

    try {
      const storageResp = await conn.send<{ cookies?: RawCdpCookieEntry[] }>(
        'Storage.getCookies',
        {},
        15_000,
      );
      if (Array.isArray(storageResp.cookies)) {
        rawCookies = storageResp.cookies;
      }
    } catch {
      // Fall back to page-scoped Network.getCookies below.
    }

    if (rawCookies.length === 0) {
      const targets = await conn.send<{
        targetInfos?: Array<{ targetId: string; type: string; url: string }>;
      }>('Target.getTargets', {}, 10_000);
      const pageTarget =
        targets.targetInfos?.find((t) => t.type === 'page' && t.url.includes('fab.com')) ??
        targets.targetInfos?.find((t) => t.type === 'page');

      if (pageTarget) {
        const attached = await conn.send<{ sessionId: string }>(
          'Target.attachToTarget',
          { targetId: pageTarget.targetId, flatten: true },
          10_000,
        );
        try {
          const netResp = await conn.send<{ cookies?: RawCdpCookieEntry[] }>(
            'Network.getCookies',
            { urls: ['https://www.fab.com', 'https://fab.com'] },
            10_000,
            attached.sessionId,
          );
          if (Array.isArray(netResp.cookies)) {
            rawCookies = netResp.cookies;
          }
        } finally {
          await conn
            .send('Target.detachFromTarget', { sessionId: attached.sessionId }, 5_000)
            .catch(() => undefined);
        }
      }
    }

    const jar = SecretFabCookieJar.fromRawCookies(toCookieInputs(rawCookies));
    if (!jar.ok) return jar;

    return ok({ browser: endpoint.value.browser, cookies: jar.value });
  } catch (error) {
    return err({
      kind: 'network_error',
      message: `Failed reading fab.com cookies from ${endpoint.value.browser}: ${error instanceof Error ? error.message : String(error)}`,
    });
  } finally {
    conn.close();
  }
}
