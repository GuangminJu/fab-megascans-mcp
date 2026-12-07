import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';

const INSPECT_CUSTOM = Symbol.for('nodejs.util.inspect.custom');

export interface FabCookieInput {
  readonly name: string;
  readonly value: string;
  readonly domain: string;
  readonly path: string;
  readonly secure: boolean;
  readonly httpOnly: boolean;
  readonly sameSite?: 'Strict' | 'Lax' | 'None';
  readonly expires?: number;
}

// Wraps sensitive browser cookies so accidental logging or JSON serialization never leaks session values.
export class SecretFabCookieJar {
  readonly #cookies: readonly FabCookieInput[];

  private constructor(cookies: readonly FabCookieInput[]) {
    this.#cookies = cookies;
  }

  static fromRawCookies(raw: readonly FabCookieInput[], nowEpochSec = Math.floor(Date.now() / 1000)): Result<SecretFabCookieJar, FabError> {
    const fabOnly = raw
      .filter((c) => isFabDomain(c.domain) && c.name.trim().length > 0 && c.value.trim().length > 0)
      .map((c) => ({
        ...c,
        domain: normalizeFabDomain(c.domain),
        path: c.path && c.path.startsWith('/') ? c.path : '/',
        expires: c.expires && c.expires > nowEpochSec ? c.expires : nowEpochSec + 14 * 24 * 3600,
      }));

    if (fabOnly.length === 0) {
      return err({
        kind: 'auth_required',
        message: 'No fab.com cookies were found. Make sure you are signed into https://www.fab.com/ in your browser.',
      });
    }

    return ok(new SecretFabCookieJar(fabOnly));
  }

  count(): number {
    return this.#cookies.length;
  }

  cookieNames(): readonly string[] {
    return this.#cookies.map((c) => c.name);
  }

  hasSessionCookie(): boolean {
    return this.#cookies.some((c) => c.name === 'fab_sessionid' || c.name === 'sessionid');
  }

  toCdpParams(): readonly FabCookieInput[] {
    return this.#cookies;
  }

  toString(): string {
    return `[REDACTED_FAB_COOKIES count=${this.#cookies.length}]`;
  }

  toJSON(): string {
    return `[REDACTED_FAB_COOKIES count=${this.#cookies.length}]`;
  }

  [INSPECT_CUSTOM](): string {
    return `SecretFabCookieJar(count=${this.#cookies.length}, names=[${this.cookieNames().join(', ')}])`;
  }
}

export function isFabDomain(domain: string): boolean {
  const clean = domain.trim().toLowerCase().replace(/^\./, '');
  return clean === 'fab.com' || clean.endsWith('.fab.com');
}

function normalizeFabDomain(domain: string): string {
  const clean = domain.trim().toLowerCase();
  if (clean === 'fab.com' || clean === '.fab.com') return '.fab.com';
  return clean;
}

export function parseDevToolsActivePort(content: string): Result<string, FabError> {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const portStr = lines[0];
  const wsPath = lines[1];
  if (!portStr || !/^\d+$/.test(portStr) || !wsPath || !wsPath.startsWith('/devtools/')) {
    return err({
      kind: 'browser_unavailable',
      message: 'Invalid DevToolsActivePort file format.',
    });
  }

  const port = Number.parseInt(portStr, 10);
  if (port < 1 || port > 65535) {
    return err({
      kind: 'browser_unavailable',
      message: `Invalid DevTools port in DevToolsActivePort: ${portStr}`,
    });
  }

  return ok(`ws://127.0.0.1:${port}${wsPath}`);
}

export function parseExtensionSyncPayload(payload: unknown): Result<SecretFabCookieJar, FabError> {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return err({
      kind: 'parse_error',
      endpoint: '/sync-fab-session',
      message: 'Extension sync payload must be a JSON object.',
    });
  }

  const rawList = (payload as { cookies?: unknown }).cookies;
  if (!Array.isArray(rawList)) {
    return err({
      kind: 'parse_error',
      endpoint: '/sync-fab-session',
      message: 'Extension sync payload is missing a cookies array.',
    });
  }

  const cookies: FabCookieInput[] = [];
  for (const item of rawList) {
    if (typeof item !== 'object' || item === null) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.name !== 'string' || typeof rec.value !== 'string' || typeof rec.domain !== 'string') {
      continue;
    }
    const sameSite =
      rec.sameSite === 'strict' || rec.sameSite === 'Strict'
        ? 'Strict'
        : rec.sameSite === 'lax' || rec.sameSite === 'Lax'
          ? 'Lax'
          : rec.sameSite === 'no_restriction' || rec.sameSite === 'None'
            ? 'None'
            : undefined;

    cookies.push({
      name: rec.name,
      value: rec.value,
      domain: rec.domain,
      path: typeof rec.path === 'string' ? rec.path : '/',
      secure: Boolean(rec.secure),
      httpOnly: Boolean(rec.httpOnly),
      sameSite,
      expires: typeof rec.expirationDate === 'number'
        ? rec.expirationDate
        : typeof rec.expires === 'number'
          ? rec.expires
          : undefined,
    });
  }

  return SecretFabCookieJar.fromRawCookies(cookies);
}

const RELEVANT_IMPORT_COOKIE_NAMES = new Set([
  'fab_sessionid',
  'fab_csrftoken',
  'csrftoken',
  'sessionid',
  'cf_clearance',
  '__cf_bm',
  'EPIC_BEARER_TOKEN',
  'EPIC_SESSION_AP',
]);

// Parses a raw Cookie header ("fab_sessionid=...; fab_csrftoken=...") or a pasted "Copy as cURL" snippet.
export function parseImportedCookieText(rawText: string): Result<SecretFabCookieJar, FabError> {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return err({
      kind: 'auth_required',
      message: 'Empty cookie input. Paste either a Cookie header or a "Copy as cURL" command from fab.com.',
    });
  }

  let cookieHeader = trimmed;

  // Handle "Copy as cURL" (bash, cmd, or PowerShell) containing -b '...' or -H 'cookie: ...'
  const curlCookieHeader =
    /(?:-H|--header)\s+["']\s*cookie\s*:\s*([^"'\r\n]+)["']/i.exec(trimmed) ??
    /(?:-b|--cookie)\s+["']([^"'\r\n]+)["']/i.exec(trimmed) ??
    /^cookie\s*:\s*(.+)$/im.exec(trimmed);

  if (curlCookieHeader?.[1]) {
    cookieHeader = curlCookieHeader[1];
  }

  const cookies: FabCookieInput[] = [];
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (!name || !value) continue;
    if (!RELEVANT_IMPORT_COOKIE_NAMES.has(name) && !name.toLowerCase().startsWith('fab_')) {
      continue;
    }

    cookies.push({
      name,
      value,
      domain: name === 'fab_sessionid' || name === 'fab_csrftoken' ? '.fab.com' : 'www.fab.com',
      path: '/',
      secure: true,
      httpOnly: name === 'fab_sessionid' || name === 'cf_clearance',
      sameSite: 'Lax',
    });
  }

  return SecretFabCookieJar.fromRawCookies(cookies);
}
