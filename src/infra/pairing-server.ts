import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { parseExtensionSyncPayload, type SecretFabCookieJar } from '../core/cookie-parser.js';
import type { AuthState, FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';

export const PAIRING_PORTS = [47821, 47822, 47823, 47824, 47825] as const;
const MAX_BODY_BYTES = 64 * 1024;

export interface PairingServerOptions {
  readonly timeoutMs: number;
  readonly ports?: readonly number[];
  readonly onCookiesReceived: (jar: SecretFabCookieJar) => Promise<Result<AuthState, FabError>>;
  readonly onListening?: (port: number) => void;
}

export function isAllowedExtensionOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  return (
    origin.startsWith('chrome-extension://') ||
    origin.startsWith('extension://') ||
    origin.startsWith('moz-extension://')
  );
}

function writeJson(res: ServerResponse, status: number, origin: string | undefined, body: unknown): void {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (origin && isAllowedExtensionOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Vary'] = 'Origin';
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

async function readBodyLimited(req: IncomingMessage): Promise<Result<string, FabError>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        resolve(err({ kind: 'parse_error', endpoint: '/sync-fab-session', message: 'Sync payload too large.' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(ok(Buffer.concat(chunks).toString('utf8')));
    });

    req.on('error', (error) => {
      if (settled) return;
      settled = true;
      resolve(err({ kind: 'network_error', message: `Failed reading sync request: ${error.message}` }));
    });
  });
}

async function bindFirstFreePort(
  server: Server,
  ports: readonly number[],
): Promise<Result<number, FabError>> {
  for (const port of ports) {
    const bound = await new Promise<number | undefined>((resolve) => {
      const onError = () => {
        server.off('listening', onListening);
        resolve(undefined);
      };
      const onListening = () => {
        server.off('error', onError);
        const addr = server.address();
        resolve(typeof addr === 'object' && addr ? addr.port : port);
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, '127.0.0.1');
    });
    if (bound !== undefined) return ok(bound);
  }

  return err({
    kind: 'io_error',
    message: `All local pairing ports (${ports.join(', ')}) are currently in use.`,
  });
}

// Ephemeral 127.0.0.1-only receiver active exclusively while fab_login is waiting for the companion extension.
export async function waitForExtensionPairing(
  options: PairingServerOptions,
): Promise<Result<{ readonly port: number; readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>> {
  const ports = options.ports ?? PAIRING_PORTS;
  let resolved = false;
  let finishPromise!: (result: Result<{ readonly port: number; readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>) => void;
  const done = new Promise<Result<{ readonly port: number; readonly auth: AuthState; readonly syncedCookieCount: number }, FabError>>(
    (resolve) => {
      finishPromise = resolve;
    },
  );

  let boundPort = 0;

  const server = createServer((req, res) => {
    const origin = req.headers.origin;
    const urlPath = (req.url ?? '/').split('?')[0];

    if (req.method === 'OPTIONS') {
      if (!isAllowedExtensionOrigin(origin)) {
        writeJson(res, 403, undefined, { ok: false, error: 'Forbidden origin' });
        return;
      }
      writeJson(res, 204, origin, {});
      return;
    }

    if (req.method === 'GET' && urlPath === '/health') {
      writeJson(res, 200, origin, { ok: true, service: 'fab-megascans-mcp', waitingForSync: !resolved });
      return;
    }

    if (req.method === 'POST' && urlPath === '/sync-fab-session') {
      if (!isAllowedExtensionOrigin(origin)) {
        writeJson(res, 403, undefined, { ok: false, error: 'Only the Fab & Megascans browser extension may sync cookies.' });
        return;
      }

      void (async () => {
        const bodyRes = await readBodyLimited(req);
        if (!bodyRes.ok) {
          writeJson(res, 400, origin, { ok: false, error: bodyRes.error.message });
          return;
        }

        let json: unknown;
        try {
          json = JSON.parse(bodyRes.value);
        } catch {
          writeJson(res, 400, origin, { ok: false, error: 'Invalid JSON body.' });
          return;
        }

        const jar = parseExtensionSyncPayload(json);
        if (!jar.ok) {
          writeJson(res, 400, origin, { ok: false, error: jar.error.message });
          return;
        }

        const verified = await options.onCookiesReceived(jar.value);
        if (!verified.ok) {
          writeJson(res, 401, origin, { ok: false, error: verified.error.message });
          return;
        }

        const accountName = verified.value.status === 'authenticated' ? verified.value.accountName : undefined;
        writeJson(res, 200, origin, {
          ok: true,
          syncedCookieCount: jar.value.count(),
          accountName,
        });

        if (!resolved) {
          resolved = true;
          finishPromise(
            ok({
              port: boundPort,
              auth: verified.value,
              syncedCookieCount: jar.value.count(),
            }),
          );
        }
      })();
      return;
    }

    writeJson(res, 404, origin, { ok: false, error: 'Not found' });
  });

  const bindRes = await bindFirstFreePort(server, ports);
  if (!bindRes.ok) {
    server.close();
    return bindRes;
  }

  boundPort = bindRes.value;
  options.onListening?.(boundPort);

  const timer = setTimeout(() => {
    if (resolved) return;
    resolved = true;
    finishPromise(
      err({
        kind: 'browser_timeout',
        message: `Timed out waiting for a click in the "Fab & Megascans MCP Connect" browser extension after ${Math.round(options.timeoutMs / 1000)}s.`,
      }),
    );
  }, options.timeoutMs);

  try {
    return await done;
  } finally {
    clearTimeout(timer);
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  }
}
