import type { SafeDirPath } from './values.js';

export interface AppConfig {
  readonly dataDir: SafeDirPath;
  readonly profileDir: SafeDirPath;
  readonly cacheDir: SafeDirPath;
  readonly thumbnailDir: SafeDirPath;
  readonly browserExecutable?: string;
  readonly headlessSession: boolean;
  readonly requestIntervalMs: number;
  readonly loginTimeoutMs: number;
  readonly requestTimeoutMs: number;
}

export type ConfigError =
  | { readonly kind: 'invalid_data_dir'; readonly key: string; readonly value: string }
  | { readonly kind: 'invalid_browser_path'; readonly key: string; readonly value: string }
  | { readonly kind: 'invalid_number'; readonly key: string; readonly value: string; readonly min: number; readonly max: number }
  | { readonly kind: 'invalid_boolean'; readonly key: string; readonly value: string };
