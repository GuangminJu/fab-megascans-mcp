import { join } from 'node:path';
import type { AppConfig, ConfigError } from '../domain/config.js';
import { err, ok, type Result } from '../domain/result.js';
import { SafeDirPath } from '../domain/values.js';

export interface EnvInput {
  readonly FAB_DATA_DIR?: string;
  readonly FAB_CACHE_DIR?: string;
  readonly FAB_BROWSER_PATH?: string;
  readonly FAB_HEADLESS?: string;
  readonly FAB_REQUEST_INTERVAL_MS?: string;
  readonly FAB_LOGIN_TIMEOUT_MS?: string;
  readonly FAB_REQUEST_TIMEOUT_MS?: string;
  readonly LOCALAPPDATA?: string;
  readonly XDG_DATA_HOME?: string;
}

const DEFAULT_REQUEST_INTERVAL_MS = 600;
const DEFAULT_LOGIN_TIMEOUT_MS = 300_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

function defaultDataDir(platform: NodeJS.Platform, homeDir: string, env: EnvInput): string {
  if (platform === 'win32') {
    const base = env.LOCALAPPDATA && env.LOCALAPPDATA.trim().length > 0
      ? env.LOCALAPPDATA
      : join(homeDir, 'AppData', 'Local');
    return join(base, 'fab-megascans-mcp');
  }
  if (platform === 'darwin') {
    return join(homeDir, 'Library', 'Application Support', 'fab-megascans-mcp');
  }
  const base = env.XDG_DATA_HOME && env.XDG_DATA_HOME.trim().length > 0
    ? env.XDG_DATA_HOME
    : join(homeDir, '.local', 'share');
  return join(base, 'fab-megascans-mcp');
}

function parseNumberEnv(
  key: string,
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): Result<number, ConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  if (!/^\d+$/.test(raw.trim())) {
    return err({ kind: 'invalid_number', key, value: raw, min, max });
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return err({ kind: 'invalid_number', key, value: raw, min, max });
  }
  return ok(parsed);
}

function parseBooleanEnv(key: string, raw: string | undefined, fallback: boolean): Result<boolean, ConfigError> {
  if (raw === undefined || raw.trim() === '') return ok(fallback);
  const normalized = raw.trim().toLowerCase();
  if (normalized === '1' || normalized === 'true' || normalized === 'yes') return ok(true);
  if (normalized === '0' || normalized === 'false' || normalized === 'no') return ok(false);
  return err({ kind: 'invalid_boolean', key, value: raw });
}

export function parseConfig(
  env: EnvInput,
  platform: NodeJS.Platform,
  homeDir: string,
): Result<AppConfig, ConfigError> {
  const rawDataDir = env.FAB_DATA_DIR && env.FAB_DATA_DIR.trim().length > 0
    ? env.FAB_DATA_DIR
    : defaultDataDir(platform, homeDir, env);
  const dataDir = SafeDirPath.parse(rawDataDir);
  if (!dataDir.ok) {
    return err({ kind: 'invalid_data_dir', key: 'FAB_DATA_DIR', value: rawDataDir });
  }

  const rawCacheDir = env.FAB_CACHE_DIR && env.FAB_CACHE_DIR.trim().length > 0
    ? env.FAB_CACHE_DIR
    : join(dataDir.value.toString(), 'cache');
  const cacheDir = SafeDirPath.parse(rawCacheDir);
  if (!cacheDir.ok) {
    return err({ kind: 'invalid_data_dir', key: 'FAB_CACHE_DIR', value: rawCacheDir });
  }

  const profileDir = SafeDirPath.parse(join(dataDir.value.toString(), 'browser-profile'));
  const thumbnailDir = SafeDirPath.parse(join(dataDir.value.toString(), 'thumbnails'));
  if (!profileDir.ok || !thumbnailDir.ok) {
    return err({ kind: 'invalid_data_dir', key: 'FAB_DATA_DIR', value: rawDataDir });
  }

  let browserExecutable: string | undefined;
  if (env.FAB_BROWSER_PATH !== undefined && env.FAB_BROWSER_PATH.trim().length > 0) {
    if (env.FAB_BROWSER_PATH.includes('\0')) {
      return err({ kind: 'invalid_browser_path', key: 'FAB_BROWSER_PATH', value: env.FAB_BROWSER_PATH });
    }
    browserExecutable = env.FAB_BROWSER_PATH.trim();
  }

  const headlessSession = parseBooleanEnv('FAB_HEADLESS', env.FAB_HEADLESS, true);
  if (!headlessSession.ok) return headlessSession;

  const requestIntervalMs = parseNumberEnv(
    'FAB_REQUEST_INTERVAL_MS',
    env.FAB_REQUEST_INTERVAL_MS,
    DEFAULT_REQUEST_INTERVAL_MS,
    0,
    60_000,
  );
  if (!requestIntervalMs.ok) return requestIntervalMs;

  const loginTimeoutMs = parseNumberEnv(
    'FAB_LOGIN_TIMEOUT_MS',
    env.FAB_LOGIN_TIMEOUT_MS,
    DEFAULT_LOGIN_TIMEOUT_MS,
    10_000,
    1_800_000,
  );
  if (!loginTimeoutMs.ok) return loginTimeoutMs;

  const requestTimeoutMs = parseNumberEnv(
    'FAB_REQUEST_TIMEOUT_MS',
    env.FAB_REQUEST_TIMEOUT_MS,
    DEFAULT_REQUEST_TIMEOUT_MS,
    3_000,
    180_000,
  );
  if (!requestTimeoutMs.ok) return requestTimeoutMs;

  return ok({
    dataDir: dataDir.value,
    profileDir: profileDir.value,
    cacheDir: cacheDir.value,
    thumbnailDir: thumbnailDir.value,
    browserExecutable,
    headlessSession: headlessSession.value,
    requestIntervalMs: requestIntervalMs.value,
    loginTimeoutMs: loginTimeoutMs.value,
    requestTimeoutMs: requestTimeoutMs.value,
  });
}
