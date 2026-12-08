import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readProfileDevToolsWsUrl, waitForDevToolsEndpoint } from '../src/infra/cdp-client.js';

function createMockChildProcess(): EventEmitter & { stderr: EventEmitter } {
  const child = new EventEmitter() as EventEmitter & { stderr: EventEmitter };
  child.stderr = new EventEmitter();
  return child;
}

describe('CDP detached launcher & DevToolsActivePort fallback', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('reads valid fresh DevToolsActivePort and ignores stale or malformed files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fab-cdp-test-'));
    tempDirs.push(dir);

    expect(readProfileDevToolsWsUrl(dir)).toBeNull();

    const portFile = join(dir, 'DevToolsActivePort');
    writeFileSync(portFile, '51048\n/devtools/browser/abc-123\n', 'utf8');
    expect(readProfileDevToolsWsUrl(dir)).toBe('ws://127.0.0.1:51048/devtools/browser/abc-123');

    // Reject stale timestamps in the past when launchStartedMs is in the future.
    expect(readProfileDevToolsWsUrl(dir, Date.now() + 60_000)).toBeNull();

    writeFileSync(portFile, 'bad-port\n/not-valid\n', 'utf8');
    expect(readProfileDevToolsWsUrl(dir)).toBeNull();
  });

  it('waits for DevToolsActivePort when outer launcher exits cleanly with code=0', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fab-cdp-detach-'));
    tempDirs.push(dir);

    const mockChild = createMockChildProcess();
    const launchStartedMs = Date.now() - 1_000;
    const promise = waitForDevToolsEndpoint(
      mockChild as unknown as ChildProcess,
      dir,
      5_000,
      launchStartedMs,
    );

    mockChild.emit('exit', 0, null);
    setTimeout(() => {
      writeFileSync(
        join(dir, 'DevToolsActivePort'),
        '53123\n/devtools/browser/detached-edge-ok\n',
        'utf8',
      );
    }, 80);

    await expect(promise).resolves.toBe('ws://127.0.0.1:53123/devtools/browser/detached-edge-ok');
  });

  it('rejects immediately on non-zero browser exit when no DevToolsActivePort exists', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fab-cdp-fail-'));
    tempDirs.push(dir);

    const mockChild = createMockChildProcess();
    const promise = waitForDevToolsEndpoint(
      mockChild as unknown as ChildProcess,
      dir,
      5_000,
      Date.now() - 1_000,
    );

    mockChild.emit('exit', 21, null);
    await expect(promise).rejects.toThrow(/code=21/);
  });
});
