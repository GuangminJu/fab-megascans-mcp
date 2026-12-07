import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildNativeHostManifest, NATIVE_HOST_NAME } from '../core/native-messaging.js';
import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';

export interface NativeHostRegistrationResult {
  readonly hostName: string;
  readonly wrapperPath: string;
  readonly manifestPaths: readonly string[];
  readonly registryKeys: readonly string[];
}

export interface RegisterNativeHostOptions {
  readonly dataDir: string;
  readonly nativeHostScriptPath: string;
  readonly nodeExecutable?: string;
  readonly platform?: NodeJS.Platform;
  readonly home?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly extraAllowedOrigins?: readonly string[];
}

function unixManifestDirectories(platform: NodeJS.Platform, home: string, env: NodeJS.ProcessEnv): string[] {
  if (platform === 'darwin') {
    const base = join(home, 'Library', 'Application Support');
    return [
      join(base, 'Google', 'Chrome', 'NativeMessagingHosts'),
      join(base, 'Microsoft Edge', 'NativeMessagingHosts'),
      join(base, 'BraveSoftware', 'Brave-Browser', 'NativeMessagingHosts'),
      join(base, 'Chromium', 'NativeMessagingHosts'),
    ];
  }
  const cfg = env.XDG_CONFIG_HOME ?? join(home, '.config');
  return [
    join(cfg, 'google-chrome', 'NativeMessagingHosts'),
    join(cfg, 'microsoft-edge', 'NativeMessagingHosts'),
    join(cfg, 'BraveSoftware', 'Brave-Browser', 'NativeMessagingHosts'),
    join(cfg, 'chromium', 'NativeMessagingHosts'),
  ];
}

export function registerNativeMessagingHost(
  options: RegisterNativeHostOptions,
): Result<NativeHostRegistrationResult, FabError> {
  const platform = options.platform ?? process.platform;
  const home = options.home ?? homedir();
  const env = options.env ?? process.env;
  const nodePath = resolve(options.nodeExecutable ?? process.execPath);
  const scriptPath = resolve(options.nativeHostScriptPath);
  const hostDir = join(resolve(options.dataDir), 'native-host');

  try {
    mkdirSync(hostDir, { recursive: true });
  } catch (error) {
    return err({
      kind: 'io_error',
      message: `Failed creating native-host directory ${hostDir}: ${error instanceof Error ? error.message : String(error)}`,
    });
  }

  if (platform === 'win32') {
    const wrapperPath = join(hostDir, 'fab-megascans-native-host.cmd');
    const manifestPath = join(hostDir, `${NATIVE_HOST_NAME}.json`);
    const manifest = buildNativeHostManifest(wrapperPath, options.extraAllowedOrigins);

    try {
      writeFileSync(wrapperPath, `@echo off\r\n"${nodePath}" "${scriptPath}"\r\n`, 'utf8');
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed writing Windows native host files: ${error instanceof Error ? error.message : String(error)}`,
      });
    }

    const keys = [
      `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`,
      `HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`,
      `HKCU\\Software\\BraveSoftware\\Brave-Browser\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`,
    ];

    const registeredKeys: string[] = [];
    for (const key of keys) {
      const res = spawnSync('reg', ['add', key, '/ve', '/t', 'REG_SZ', '/d', manifestPath, '/f'], {
        encoding: 'utf8',
        windowsHide: true,
      });
      if (res.status === 0) {
        registeredKeys.push(key);
      }
    }

    if (registeredKeys.length === 0) {
      return err({
        kind: 'io_error',
        message: 'Failed registering Native Messaging host keys in Windows HKCU registry.',
      });
    }

    return ok({
      hostName: NATIVE_HOST_NAME,
      wrapperPath,
      manifestPaths: [manifestPath],
      registryKeys: registeredKeys,
    });
  }

  const wrapperPath = join(hostDir, 'fab-megascans-native-host.sh');
  const manifest = buildNativeHostManifest(wrapperPath, options.extraAllowedOrigins);
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;

  try {
    const escapedNode = nodePath.replace(/'/g, `'\\''`);
    const escapedScript = scriptPath.replace(/'/g, `'\\''`);
    writeFileSync(wrapperPath, `#!/usr/bin/env sh\nexec '${escapedNode}' '${escapedScript}'\n`, 'utf8');
    chmodSync(wrapperPath, 0o755);

    const manifestPaths: string[] = [];
    for (const dir of unixManifestDirectories(platform, home, env)) {
      mkdirSync(dir, { recursive: true });
      const target = join(dir, `${NATIVE_HOST_NAME}.json`);
      writeFileSync(target, manifestJson, 'utf8');
      manifestPaths.push(target);
    }

    return ok({
      hostName: NATIVE_HOST_NAME,
      wrapperPath,
      manifestPaths,
      registryKeys: [],
    });
  } catch (error) {
    return err({
      kind: 'io_error',
      message: `Failed writing Native Messaging host files: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
}
