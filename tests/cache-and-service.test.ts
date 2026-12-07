import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AssetService } from '../src/app/asset-service.js';
import { parseConfig } from '../src/core/config-parser.js';
import type { HttpResponseSnapshot } from '../src/core/fab-parser.js';
import { ok } from '../src/domain/result.js';
import { resolveSafeZipEntryPath, type ArchiveDownloader } from '../src/infra/archive-downloader.js';
import type { BrowserSession, CdpCookie, InPageFetchOptions } from '../src/infra/cdp-client.js';
import { FabGateway } from '../src/infra/fab-gateway.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'fab-megascans-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

class FakeBrowserSession implements BrowserSession {
  readonly requests: Array<{ path: string; options?: InPageFetchOptions }> = [];
  readonly #routes: Map<string, (options?: InPageFetchOptions) => HttpResponseSnapshot>;
  readonly #cookies: readonly CdpCookie[];
  #alive = true;

  constructor(
    routes: Record<string, (options?: InPageFetchOptions) => HttpResponseSnapshot>,
    cookies: readonly CdpCookie[] = [{ name: 'fab_csrftoken', value: 'csrf-test-token', domain: '.fab.com' }],
  ) {
    this.#routes = new Map(Object.entries(routes));
    this.#cookies = cookies;
  }

  async navigate() {
    return ok(undefined);
  }

  async getPageInfo() {
    return ok({ url: 'https://www.fab.com/', title: 'Fab' });
  }

  async getCookies() {
    return ok(this.#cookies);
  }

  async setCookies() {
    return ok(undefined);
  }

  async fetchInPage(path: string, options?: InPageFetchOptions) {
    this.requests.push({ path, options });
    const handler = this.#routes.get(path);
    if (!handler) {
      return ok({ status: 404, contentType: 'application/json', bodyText: '{"detail":"not found"}' });
    }
    return ok(handler(options));
  }

  isAlive(): boolean {
    return this.#alive;
  }

  async close(): Promise<void> {
    this.#alive = false;
  }
}

describe('Zip-Slip guard', () => {
  it('blocks archive entries that escape the destination directory', () => {
    const root = makeTempDir();
    expect(resolveSafeZipEntryPath(root, '../escape.txt').ok).toBe(false);
    expect(resolveSafeZipEntryPath(root, '/etc/passwd').ok).toBe(false);
    expect(resolveSafeZipEntryPath(root, 'nested/../../escape.txt').ok).toBe(false);
    expect(resolveSafeZipEntryPath(root, 'textures/albedo.png').ok).toBe(true);
  });
});

describe('AssetService end-to-end transaction', () => {
  it('claims a free Megascans asset, commits to cache atomically, and serves subsequent downloads offline', async () => {
    const root = makeTempDir();
    const outDir = join(root, 'project-assets');
    const uid = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

    const cfg = parseConfig(
      {
        FAB_DATA_DIR: join(root, 'data'),
        FAB_BROWSER_PATH: process.execPath,
        FAB_REQUEST_INTERVAL_MS: '0',
      },
      process.platform,
      root,
    );
    if (!cfg.ok) throw new Error('config failed');

    const fakeSession = new FakeBrowserSession({
      [`/i/listings/${uid}`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify({
          uid,
          title: 'Mossy Stone Wall',
          description: 'Photoscanned stone wall',
          user: { sellerName: 'Quixel Megascans' },
          licenses: [{ offerId: 'offer-free-99', slug: 'standard', priceTier: { price: 0 } }],
        }),
      }),
      [`/i/listings/${uid}/asset-formats`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify([
          {
            assetFormatType: { code: 'gltf', name: 'glTF' },
            files: [{ uid: 'file-77', name: 'mossy_wall_medium.glb', size: 128 }],
          },
        ]),
      }),
      [`/i/users/me/listings-states?listing_ids=${uid}`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify([{ uid, acquired: false }]),
      }),
      [`/i/listings/${uid}/add-to-library`]: (opts) => {
        expect(opts?.method).toBe('POST');
        expect(opts?.headers?.['X-CsrfToken']).toBe('csrf-test-token');
        expect(opts?.formFields?.offer_id).toBe('offer-free-99');
        return { status: 204, contentType: 'application/json', bodyText: '' };
      },
      [`/i/listings/${uid}/asset-formats/gltf/files/file-77/download-info`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify({
          downloadInfo: [{ downloadUrl: 'https://cdn.epicgames.com/mossy_wall_medium.glb?cf_token=secret' }],
        }),
      }),
    });

    let downloadCalls = 0;
    const fakeDownloader: ArchiveDownloader = {
      async download(_url, destPath) {
        downloadCalls++;
        writeFileSync(destPath, Buffer.from('GLTF-BINARY-STUB'));
        return ok({
          path: destPath,
          sizeBytes: 16,
          sha256: 'deadbeef',
          suggestedFileName: 'mossy_wall_medium.glb',
        });
      },
      async extractIfZip() {
        return ok([]);
      },
    };

    const gateway = new FabGateway({
      config: cfg.value,
      launchBrowser: async () => ok(fakeSession),
      idleCloseMs: 0,
    });
    const service = new AssetService({
      config: cfg.value,
      gateway,
      downloader: fakeDownloader,
      nowIso: () => '2026-12-07T00:00:00.000Z',
    });

    const first = await service.download({ uid, format: 'gltf', tier: 'medium', outputDir: outDir });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.value.fromCache).toBe(false);
    expect(first.value.claimedFreeLicense).toBe(true);
    expect(downloadCalls).toBe(1);
    expect(existsSync(join(first.value.record.assetDir, 'asset-manifest.json'))).toBe(true);
    expect(first.value.copiedToDir).toBeDefined();
    expect(readFileSync(join(first.value.copiedToDir!, 'mossy_wall_medium.glb'), 'utf8')).toBe('GLTF-BINARY-STUB');

    // Second call must hit cache without calling downloader again.
    const second = await service.download({ uid, format: 'gltf', tier: 'medium' });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.fromCache).toBe(true);
    expect(downloadCalls).toBe(1);

    const cached = service.listCache({ query: 'mossy' });
    expect(cached.ok).toBe(true);
    if (cached.ok) expect(cached.value).toHaveLength(1);

    await service.close();
  });

  it('refuses unowned paid assets without claiming or downloading', async () => {
    const root = makeTempDir();
    const uid = 'ffffffff-1111-4222-8333-444444444444';
    const cfg = parseConfig(
      {
        FAB_DATA_DIR: join(root, 'data'),
        FAB_BROWSER_PATH: process.execPath,
        FAB_REQUEST_INTERVAL_MS: '0',
      },
      process.platform,
      root,
    );
    if (!cfg.ok) throw new Error('config failed');

    const fakeSession = new FakeBrowserSession({
      [`/i/listings/${uid}`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify({
          uid,
          title: 'Paid Sci-Fi Tank',
          user: { sellerName: 'ProStudio' },
          licenses: [{ offerId: 'offer-paid', slug: 'standard', priceTier: { price: 49.99 } }],
        }),
      }),
      [`/i/users/me/listings-states?listing_ids=${uid}`]: () => ({
        status: 200,
        contentType: 'application/json',
        bodyText: JSON.stringify([{ uid, acquired: false }]),
      }),
    });

    const gateway = new FabGateway({
      config: cfg.value,
      launchBrowser: async () => ok(fakeSession),
      idleCloseMs: 0,
    });
    const service = new AssetService({ config: cfg.value, gateway });

    const res = await service.download({ uid });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.kind).toBe('paid_asset_blocked');
    expect(fakeSession.requests.some((r) => r.path.includes('add-to-library'))).toBe(false);

    await service.close();
  });
});
