import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseImportedCookieText, type SecretFabCookieJar } from '../core/cookie-parser.js';
import {
  detectHttpFailure,
  parseAssetFormatsPayload,
  parseAuthUserPayload,
  parseDownloadInfo,
  parseLibraryResponse,
  parseListingDetail,
  parseSearchResponse,
} from '../core/fab-parser.js';
import {
  buildAddToLibraryPath,
  buildAssetFormatsPath,
  buildDownloadInfoPath,
  buildLibrarySearchPath,
  buildListingDetailPath,
  buildListingsStatesPath,
  buildSearchPath,
  FAB_ORIGIN,
} from '../core/fab-query.js';
import type { AppConfig } from '../domain/config.js';
import type {
  AssetDetail,
  AssetFileOption,
  AuthState,
  FabError,
  LibraryPage,
  LibraryQuery,
  SearchPage,
  SearchQuery,
} from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import { ListingUid, SecretCsrfToken, type SignedDownloadUrl } from '../domain/values.js';
import { findBrowserExecutable } from './browser-finder.js';
import {
  CdpBrowserSession,
  launchCleanBrowserUntilClosed,
  readFabCookiesFromRunningBrowser,
  type BrowserSession,
  type CleanLoginBrowserOptions,
  type LaunchBrowserOptions,
} from './cdp-client.js';
import { waitForExtensionPairing } from './pairing-server.js';

export type SessionLauncher = (options: LaunchBrowserOptions) => Promise<Result<BrowserSession, FabError>>;
export type CleanLoginLauncher = (options: CleanLoginBrowserOptions) => Promise<Result<void, FabError>>;
export type RunningBrowserCookieReader = (options?: {
  readonly cdpUrl?: string;
  readonly timeoutMs?: number;
}) => Promise<Result<{ readonly browser: string; readonly cookies: SecretFabCookieJar }, FabError>>;

export interface FabGatewayDeps {
  readonly config: AppConfig;
  readonly launchBrowser?: SessionLauncher;
  readonly launchCleanLogin?: CleanLoginLauncher;
  readonly readRunningBrowserCookies?: RunningBrowserCookieReader;
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly idleCloseMs?: number;
}

const DEFAULT_IDLE_CLOSE_MS = 90_000;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseJsonBody(endpoint: string, bodyText: string): Result<unknown, FabError> {
  try {
    return ok(JSON.parse(bodyText));
  } catch (error) {
    return err({
      kind: 'parse_error',
      endpoint,
      message: `Invalid JSON returned from ${endpoint}: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
}

export class FabGateway {
  readonly #config: AppConfig;
  readonly #launchBrowser: SessionLauncher;
  readonly #launchCleanLogin: CleanLoginLauncher;
  readonly #readRunningBrowserCookies: RunningBrowserCookieReader;
  readonly #now: () => number;
  readonly #sleep: (ms: number) => Promise<void>;
  readonly #idleCloseMs: number;

  #session: BrowserSession | undefined;
  #idleTimer: NodeJS.Timeout | undefined;
  #lastRequestAt = 0;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(deps: FabGatewayDeps) {
    this.#config = deps.config;
    this.#launchBrowser = deps.launchBrowser ?? ((opts) => CdpBrowserSession.launch(opts));
    this.#launchCleanLogin = deps.launchCleanLogin ?? launchCleanBrowserUntilClosed;
    this.#readRunningBrowserCookies = deps.readRunningBrowserCookies ?? readFabCookiesFromRunningBrowser;
    this.#now = deps.now ?? Date.now;
    this.#sleep = deps.sleep ?? defaultSleep;
    this.#idleCloseMs = deps.idleCloseMs ?? DEFAULT_IDLE_CLOSE_MS;
  }

  #serialize<T>(work: () => Promise<T>): Promise<T> {
    const next = this.#queue.then(work, work);
    this.#queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async #paceRequests(): Promise<void> {
    const interval = this.#config.requestIntervalMs;
    if (interval <= 0) return;
    const elapsed = this.#now() - this.#lastRequestAt;
    if (elapsed < interval) {
      await this.#sleep(interval - elapsed);
    }
    this.#lastRequestAt = this.#now();
  }

  #scheduleIdleClose(): void {
    if (this.#idleTimer) clearTimeout(this.#idleTimer);
    if (this.#idleCloseMs <= 0) return;
    this.#idleTimer = setTimeout(() => {
      void this.close();
    }, this.#idleCloseMs);
    this.#idleTimer.unref();
  }

  async #ensureBackgroundSession(): Promise<Result<BrowserSession, FabError>> {
    if (this.#session && this.#session.isAlive()) {
      this.#scheduleIdleClose();
      return ok(this.#session);
    }

    const browserPath = findBrowserExecutable(this.#config.browserExecutable);
    if (!browserPath.ok) return browserPath;

    const launched = await this.#launchBrowser({
      executablePath: browserPath.value,
      profileDir: this.#config.profileDir.toString(),
      visible: !this.#config.headlessSession,
      initialUrl: `${FAB_ORIGIN}/`,
    });
    if (!launched.ok) return launched;

    const session = launched.value;
    const nav = await session.navigate(`${FAB_ORIGIN}/`, this.#config.requestTimeoutMs);
    if (!nav.ok) {
      await session.close();
      return nav;
    }

    this.#session = session;
    this.#scheduleIdleClose();
    return ok(session);
  }

  async #readCsrfToken(session: BrowserSession): Promise<Result<SecretCsrfToken, FabError>> {
    const cookies = await session.getCookies([FAB_ORIGIN]);
    if (!cookies.ok) return cookies;

    const csrfCookie = cookies.value.find(
      (c) => c.name === 'fab_csrftoken' || c.name === 'csrftoken',
    );
    if (!csrfCookie) {
      return err({
        kind: 'auth_required',
        message: 'Missing Fab CSRF cookie. Run fab_login to refresh your browser session.',
      });
    }

    const parsed = SecretCsrfToken.parse(csrfCookie.value);
    if (!parsed.ok) {
      return err({
        kind: 'auth_required',
        message: 'Invalid Fab CSRF cookie. Run fab_login to refresh your browser session.',
      });
    }
    return ok(parsed.value);
  }

  async #probeAuthOnSession(session: BrowserSession): Promise<AuthState> {
    const pageInfo = await session.getPageInfo();
    if (pageInfo.ok) {
      const titleLower = pageInfo.value.title.toLowerCase();
      if (titleLower.includes('just a moment') || titleLower.includes('attention required')) {
        return {
          status: 'verification_required',
          reason: 'Fab.com is showing a human verification page in the browser.',
        };
      }
    }

    const mePaths = ['/i/users/me', '/i/user/me'];
    for (const path of mePaths) {
      const resp = await session.fetchInPage(path, { timeoutMs: this.#config.requestTimeoutMs });
      if (!resp.ok) continue;

      const failure = detectHttpFailure(path, resp.value);
      if (failure?.kind === 'verification_required') {
        return { status: 'verification_required', reason: failure.message };
      }
      if (resp.value.status === 404) {
        continue;
      }
      if (resp.value.status === 401 || resp.value.status === 403) {
        return { status: 'unauthenticated', reason: 'Not signed in on Fab.com.' };
      }
      if (resp.value.status >= 200 && resp.value.status < 300) {
        const parsedJson = parseJsonBody(path, resp.value.bodyText);
        if (parsedJson.ok) {
          const auth = parseAuthUserPayload(parsedJson.value);
          if (auth.status === 'authenticated') return auth;
        }
      }
    }

    const cookies = await session.getCookies([FAB_ORIGIN]);
    if (cookies.ok) {
      const hasSession = cookies.value.some(
        (c) => c.name === 'fab_sessionid' && c.value.trim().length > 0,
      );
      if (hasSession) {
        return { status: 'authenticated' };
      }
    }

    return { status: 'unauthenticated', reason: 'No active Fab.com login session found.' };
  }

  async checkAuthStatus(): Promise<Result<AuthState, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      return ok(await this.#probeAuthOnSession(session.value));
    });
  }

  async #installCookiesAndVerifyUnlocked(jar: SecretFabCookieJar): Promise<Result<AuthState, FabError>> {
    const session = await this.#ensureBackgroundSession();
    if (!session.ok) return session;

    const written = await session.value.setCookies(jar);
    if (!written.ok) return written;

    const reloaded = await session.value.navigate(`${FAB_ORIGIN}/`, this.#config.requestTimeoutMs);
    if (!reloaded.ok) return reloaded;

    const auth = await this.#probeAuthOnSession(session.value);
    if (auth.status === 'authenticated') {
      // Close briefly so Chrome flushes the new cookies cleanly to the profile SQLite store.
      await this.#closeUnlocked();
      return ok(auth);
    }
    if (auth.status === 'verification_required') {
      return err({ kind: 'verification_required', message: auth.reason });
    }
    return err({
      kind: 'auth_required',
      message: 'Synced fab.com cookies, but Fab.com still reports the session as unauthenticated. Make sure you are signed in on https://www.fab.com/ in your browser.',
    });
  }

  async installSyncedCookies(jar: SecretFabCookieJar): Promise<Result<AuthState, FabError>> {
    return this.#serialize(() => this.#installCookiesAndVerifyUnlocked(jar));
  }

  async waitForExtensionSync(options: {
    readonly timeoutMs?: number;
    readonly onListening?: (port: number) => void;
  } = {}): Promise<Result<{ readonly port: number; readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>> {
    return this.#serialize(async () => {
      return waitForExtensionPairing({
        timeoutMs: options.timeoutMs ?? this.#config.loginTimeoutMs,
        onListening: options.onListening,
        onCookiesReceived: (jar) => this.#installCookiesAndVerifyUnlocked(jar),
      });
    });
  }

  async syncFromRunningBrowser(options: { readonly cdpUrl?: string; readonly timeoutMs?: number } = {}): Promise<Result<{ readonly browser: string; readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>> {
    return this.#serialize(async () => {
      const read = await this.#readRunningBrowserCookies(options);
      if (!read.ok) return read;

      const verified = await this.#installCookiesAndVerifyUnlocked(read.value.cookies);
      if (!verified.ok) return verified;

      return ok({
        browser: read.value.browser,
        auth: verified.value,
        syncedCookieCount: read.value.cookies.count(),
      });
    });
  }

  async importSessionFromText(rawText: string): Promise<Result<{ readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>> {
    return this.#serialize(async () => {
      const parsed = parseImportedCookieText(rawText);
      if (!parsed.ok) return parsed;

      const verified = await this.#installCookiesAndVerifyUnlocked(parsed.value);
      if (!verified.ok) return verified;

      return ok({
        auth: verified.value,
        syncedCookieCount: parsed.value.count(),
      });
    });
  }

  async interactiveLogin(timeoutMs?: number): Promise<Result<AuthState, FabError>> {
    return this.#serialize(async () => {
      // Close any headless background browser first so the dedicated profile directory is unlocked.
      await this.#closeUnlocked();

      const browserPath = findBrowserExecutable(this.#config.browserExecutable);
      if (!browserPath.ok) return browserPath;

      const loginRun = await this.#launchCleanLogin({
        executablePath: browserPath.value,
        profileDir: this.#config.profileDir.toString(),
        initialUrl: `${FAB_ORIGIN}/`,
        timeoutMs: timeoutMs ?? this.#config.loginTimeoutMs,
      });
      if (!loginRun.ok) return loginRun;

      // Wait briefly for Windows file handles on the closed browser profile to release.
      await this.#sleep(800);

      const verifySession = await this.#ensureBackgroundSession();
      if (!verifySession.ok) return verifySession;

      const auth = await this.#probeAuthOnSession(verifySession.value);
      if (auth.status === 'authenticated') {
        return ok(auth);
      }
      if (auth.status === 'verification_required') {
        return err({ kind: 'verification_required', message: auth.reason });
      }
      return err({
        kind: 'auth_required',
        message: 'Browser closed, but no authenticated Fab.com session was detected. Please sign in completely on fab.com before closing the window.',
      });
    });
  }

  async search(query: SearchQuery): Promise<Result<SearchPage, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      await this.#paceRequests();
      const path = buildSearchPath(query);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!resp.ok) return resp;

      const failure = detectHttpFailure(path, resp.value);
      if (failure) return err(failure);

      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;

      return parseSearchResponse(json.value);
    });
  }

  async searchLibrary(query: LibraryQuery): Promise<Result<LibraryPage, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      await this.#paceRequests();
      const path = buildLibrarySearchPath(query);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!resp.ok) return resp;

      const failure = detectHttpFailure(path, resp.value);
      if (failure) return err(failure);

      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;

      return parseLibraryResponse(json.value);
    });
  }

  async getAssetDetail(uid: ListingUid): Promise<Result<AssetDetail, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      await this.#paceRequests();
      const detailPath = buildListingDetailPath(uid);
      const detailResp = await session.value.fetchInPage(detailPath, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!detailResp.ok) return detailResp;

      const detailFailure = detectHttpFailure(detailPath, detailResp.value, uid.toString());
      if (detailFailure) return err(detailFailure);

      const detailJson = parseJsonBody(detailPath, detailResp.value.bodyText);
      if (!detailJson.ok) return detailJson;

      let formatsJson: unknown;
      await this.#paceRequests();
      const formatsPath = buildAssetFormatsPath(uid);
      const formatsResp = await session.value.fetchInPage(formatsPath, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (formatsResp.ok && formatsResp.value.status >= 200 && formatsResp.value.status < 300) {
        const parsedFormats = parseJsonBody(formatsPath, formatsResp.value.bodyText);
        if (parsedFormats.ok) formatsJson = parsedFormats.value;
      }

      let stateJson: unknown;
      await this.#paceRequests();
      const statePath = buildListingsStatesPath(uid);
      const stateResp = await session.value.fetchInPage(statePath, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (stateResp.ok && stateResp.value.status >= 200 && stateResp.value.status < 300) {
        const parsedState = parseJsonBody(statePath, stateResp.value.bodyText);
        if (parsedState.ok) stateJson = parsedState.value;
      }

      return parseListingDetail(detailJson.value, formatsJson, stateJson);
    });
  }

  async fetchAssetFormats(uid: ListingUid): Promise<Result<readonly AssetFileOption[], FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      await this.#paceRequests();
      const path = buildAssetFormatsPath(uid);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!resp.ok) return resp;

      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);

      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;

      return parseAssetFormatsPayload(json.value);
    });
  }

  async claimFreeAsset(uid: ListingUid, offerId: string): Promise<Result<void, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      const csrf = await this.#readCsrfToken(session.value);
      if (!csrf.ok) return csrf;

      await this.#paceRequests();
      const path = buildAddToLibraryPath(uid);
      const resp = await session.value.fetchInPage(path, {
        method: 'POST',
        headers: {
          'X-CsrfToken': csrf.value.toHeaderValue(),
          'X-Requested-With': 'XMLHttpRequest',
        },
        formFields: { offer_id: offerId },
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!resp.ok) return resp;

      // 200/201/204 mean acquired; 409 often means already in library.
      if (resp.value.status === 409) return ok(undefined);

      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);

      return ok(undefined);
    });
  }

  async resolveDownloadUrl(
    uid: ListingUid,
    formatCode: string,
    fileUid: string,
    fileName = '',
  ): Promise<Result<SignedDownloadUrl, FabError>> {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;

      await this.#paceRequests();
      const path = buildDownloadInfoPath(uid, formatCode, fileUid);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs,
      });
      if (!resp.ok) return resp;

      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);

      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;

      return parseDownloadInfo(json.value, path, uid.toString(), fileName);
    });
  }

  async downloadThumbnail(thumbnailUrl: string, targetPath: string): Promise<Result<string, FabError>> {
    try {
      const response = await fetch(thumbnailUrl, {
        signal: AbortSignal.timeout(this.#config.requestTimeoutMs),
      });
      if (!response.ok) {
        return err({
          kind: 'network_error',
          message: `Thumbnail download returned HTTP ${response.status}.`,
        });
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      mkdirSync(dirname(targetPath), { recursive: true });
      const tempPath = `${targetPath}.tmp-${process.pid}`;
      writeFileSync(tempPath, bytes);
      renameSync(tempPath, targetPath);
      return ok(targetPath);
    } catch (error) {
      return err({
        kind: 'network_error',
        message: `Thumbnail download failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async #closeUnlocked(): Promise<void> {
    if (this.#idleTimer) {
      clearTimeout(this.#idleTimer);
      this.#idleTimer = undefined;
    }
    const active = this.#session;
    this.#session = undefined;
    if (active) {
      await active.close();
    }
  }

  async close(): Promise<void> {
    await this.#serialize(() => this.#closeUnlocked());
  }
}
