import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';

export interface BrowserCandidateEnv {
  readonly PROGRAMFILES?: string;
  readonly 'PROGRAMFILES(X86)'?: string;
  readonly LOCALAPPDATA?: string;
}

export function candidateBrowserPaths(
  platform: NodeJS.Platform,
  env: BrowserCandidateEnv,
): string[] {
  if (platform === 'win32') {
    const pf = env.PROGRAMFILES ?? 'C:\\Program Files';
    const pf86 = env['PROGRAMFILES(X86)'] ?? 'C:\\Program Files (x86)';
    const local = env.LOCALAPPDATA ?? '';
    const list = [
      join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
    ];
    if (local.length > 0) {
      list.push(
        join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      );
    }
    return list;
  }

  if (platform === 'darwin') {
    return [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ];
  }

  return [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/microsoft-edge',
    '/usr/bin/microsoft-edge-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/brave-browser',
    '/snap/bin/chromium',
  ];
}

export function findBrowserExecutable(
  explicitPath: string | undefined,
  platform: NodeJS.Platform = process.platform,
  env: BrowserCandidateEnv = process.env,
  fileExists: (path: string) => boolean = existsSync,
): Result<string, FabError> {
  if (explicitPath) {
    if (fileExists(explicitPath)) {
      return ok(explicitPath);
    }
    return err({
      kind: 'browser_unavailable',
      message: `Configured FAB_BROWSER_PATH does not exist: ${explicitPath}`,
    });
  }

  for (const candidate of candidateBrowserPaths(platform, env)) {
    if (fileExists(candidate)) {
      return ok(candidate);
    }
  }

  return err({
    kind: 'browser_unavailable',
    message:
      'Could not find Chrome, Edge, Brave, or Chromium on this machine. Install Chrome/Edge or set FAB_BROWSER_PATH.',
  });
}
