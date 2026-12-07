import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import {
  buildCacheSlotDir,
  filterCachedAssets,
  sanitizeSegment,
  type CacheFilter,
} from '../core/asset-selector.js';
import type { CachedAssetRecord, FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import type { FormatPreference, QualityTier } from '../domain/values.js';

interface CacheIndexFile {
  readonly schemaVersion: 1;
  readonly assets: readonly CachedAssetRecord[];
}

export class CacheStore {
  readonly #cacheDir: string;
  readonly #indexPath: string;

  constructor(cacheDir: string) {
    this.#cacheDir = cacheDir;
    this.#indexPath = join(cacheDir, 'index.json');
  }

  #readIndex(): Result<readonly CachedAssetRecord[], FabError> {
    if (!existsSync(this.#indexPath)) {
      return ok([]);
    }
    try {
      const parsed = JSON.parse(readFileSync(this.#indexPath, 'utf8')) as Partial<CacheIndexFile>;
      if (!Array.isArray(parsed.assets)) {
        return ok([]);
      }
      return ok(parsed.assets.filter((rec) => typeof rec?.uid === 'string' && existsSync(rec.assetDir)));
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed reading cache index ${this.#indexPath}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  #writeIndexAtomic(records: readonly CachedAssetRecord[]): Result<void, FabError> {
    try {
      mkdirSync(dirname(this.#indexPath), { recursive: true });
      const payload: CacheIndexFile = { schemaVersion: 1, assets: records };
      const tempPath = `${this.#indexPath}.tmp-${process.pid}-${Date.now()}`;
      writeFileSync(tempPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
      renameSync(tempPath, this.#indexPath);
      return ok(undefined);
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed updating cache index: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  createStagingDir(uid: string): Result<string, FabError> {
    const dir = join(
      this.#cacheDir,
      '.staging',
      `${sanitizeSegment(uid)}-${process.pid}-${Date.now()}`,
    );
    try {
      mkdirSync(dir, { recursive: true });
      return ok(dir);
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed creating staging directory: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  slotDir(uid: string, formatCode: string, tier: QualityTier, fileUid?: string): string {
    return buildCacheSlotDir(this.#cacheDir, uid, formatCode, tier, fileUid);
  }

  findCached(
    uid: string,
    preferredFormat: FormatPreference,
    preferredTier: QualityTier,
    explicitFileUid?: string,
  ): Result<CachedAssetRecord | undefined, FabError> {
    const index = this.#readIndex();
    if (!index.ok) return index;

    const candidates = index.value.filter((rec) => rec.uid === uid && existsSync(rec.assetDir));
    if (candidates.length === 0) return ok(undefined);

    if (explicitFileUid) {
      return ok(candidates.find((rec) => rec.fileUid === explicitFileUid));
    }

    const exact = candidates.find(
      (rec) =>
        (preferredFormat === 'any' || rec.normalizedFormat === preferredFormat) &&
        (preferredTier === 'any' || rec.tier === preferredTier),
    );
    if (exact) return ok(exact);

    if (preferredTier === 'any') {
      const formatMatch = candidates.find(
        (rec) => preferredFormat === 'any' || rec.normalizedFormat === preferredFormat,
      );
      if (formatMatch) return ok(formatMatch);
    }

    return ok(undefined);
  }

  // Transactional commit: manifest is written inside staging, then swapped into final slot before index update.
  commitPrepared(
    stagingDir: string,
    record: CachedAssetRecord,
  ): Result<CachedAssetRecord, FabError> {
    const finalDir = record.assetDir;
    const backupDir = `${finalDir}.old-${process.pid}-${Date.now()}`;
    let movedOld = false;

    try {
      const manifestPath = join(stagingDir, 'asset-manifest.json');
      writeFileSync(manifestPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');

      mkdirSync(dirname(finalDir), { recursive: true });
      if (existsSync(finalDir)) {
        renameSync(finalDir, backupDir);
        movedOld = true;
      }

      renameSync(stagingDir, finalDir);
      if (movedOld) {
        rmSync(backupDir, { recursive: true, force: true });
      }
    } catch (error) {
      if (movedOld && existsSync(backupDir) && !existsSync(finalDir)) {
        try {
          renameSync(backupDir, finalDir);
        } catch {
          // Preserve error below.
        }
      }
      return err({
        kind: 'io_error',
        message: `Failed committing cached asset to ${finalDir}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }

    const current = this.#readIndex();
    if (!current.ok) return current;

    const updated = [
      ...current.value.filter(
        (rec) =>
          !(
            rec.uid === record.uid &&
            (record.fileUid ? rec.fileUid === record.fileUid : rec.formatCode === record.formatCode && rec.tier === record.tier)
          ),
      ),
      record,
    ];
    const saved = this.#writeIndexAtomic(updated);
    if (!saved.ok) return saved;

    return ok(record);
  }

  copyToOutput(record: CachedAssetRecord, outputDir: string): Result<string, FabError> {
    const folderName = `${sanitizeSegment(record.title)}_${sanitizeSegment(record.uid)}`;
    const targetDir = join(outputDir, folderName);
    try {
      mkdirSync(targetDir, { recursive: true });
      cpSync(record.assetDir, targetDir, { recursive: true, force: true });
      return ok(targetDir);
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed copying cached asset to ${targetDir}: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  list(filter: CacheFilter = {}): Result<readonly CachedAssetRecord[], FabError> {
    const index = this.#readIndex();
    if (!index.ok) return index;
    return ok(filterCachedAssets(index.value, filter));
  }
}
