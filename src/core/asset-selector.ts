import { join } from 'node:path';
import type { AssetDetail, AssetFileOption, CachedAssetRecord, FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import type { FormatPreference, QualityTier } from '../domain/values.js';

export type EntitlementDecision =
  | { readonly kind: 'already_owned' }
  | { readonly kind: 'claim_free'; readonly offerId: string }
  | { readonly kind: 'free_direct' }
  | { readonly kind: 'blocked_paid'; readonly priceUsd: number };

function freeLicenseRank(slug: string, label: string): number {
  const lower = `${slug} ${label}`.toLowerCase();
  if (lower.includes('uefn')) return 99;
  if (slug.toLowerCase() === 'personal') return 0;
  if (slug.toLowerCase() === 'standard') return 1;
  if (slug.toLowerCase() === 'professional') return 2;
  return 10;
}

// Safety invariant: never purchase or claim any non-free asset automatically.
export function evaluateEntitlement(detail: AssetDetail): EntitlementDecision {
  if (detail.isOwned) {
    return { kind: 'already_owned' };
  }

  const freeLicenses = detail.licenses
    .filter((lic) => lic.isFree)
    .sort((a, b) => freeLicenseRank(a.slug, a.label) - freeLicenseRank(b.slug, b.label));

  const bestFree = freeLicenses[0];
  if (bestFree) {
    if (bestFree.offerId.length > 0) {
      return { kind: 'claim_free', offerId: bestFree.offerId };
    }
    return { kind: 'free_direct' };
  }

  if (detail.isFree) {
    return { kind: 'free_direct' };
  }

  return {
    kind: 'blocked_paid',
    priceUsd: detail.lowestPriceUsd >= 0 ? detail.lowestPriceUsd : -1,
  };
}

const FORMAT_FALLBACK_ORDER: Record<FormatPreference, readonly FormatPreference[]> = {
  gltf: ['gltf', 'fbx', 'usd', 'obj', 'texture', 'blender', 'any', 'ue'],
  fbx: ['fbx', 'gltf', 'usd', 'obj', 'texture', 'blender', 'any', 'ue'],
  usd: ['usd', 'gltf', 'fbx', 'obj', 'texture', 'blender', 'any', 'ue'],
  obj: ['obj', 'fbx', 'gltf', 'usd', 'texture', 'blender', 'any', 'ue'],
  texture: ['texture', 'gltf', 'fbx', 'any', 'usd', 'obj', 'blender', 'ue'],
  blender: ['blender', 'gltf', 'fbx', 'usd', 'obj', 'texture', 'any', 'ue'],
  ue: ['ue', 'gltf', 'fbx', 'usd', 'obj', 'texture', 'blender', 'any'],
  any: ['gltf', 'fbx', 'texture', 'usd', 'obj', 'blender', 'any', 'ue'],
};

const TIER_PREFERENCE_ORDER: Record<QualityTier, readonly QualityTier[]> = {
  low: ['low', 'medium', 'any', 'high', 'raw'],
  medium: ['medium', 'low', 'any', 'high', 'raw'],
  high: ['high', 'medium', 'raw', 'any', 'low'],
  raw: ['raw', 'high', 'medium', 'any', 'low'],
  any: ['medium', 'high', 'low', 'any', 'raw'],
};

export function selectAssetFile(
  uid: string,
  files: readonly AssetFileOption[],
  preferredFormat: FormatPreference,
  preferredTier: QualityTier,
  strictFormat: boolean,
  explicitFileUid?: string,
): Result<AssetFileOption, FabError> {
  // Exclude virtual UEFN reference paths that are not downloadable files.
  const downloadable = files.filter(
    (file) => file.formatCode.toLowerCase() !== 'uefn' && !file.fileName.startsWith('/'),
  );

  if (explicitFileUid) {
    const exact = downloadable.find((file) => file.fileUid === explicitFileUid);
    if (!exact) {
      return err({
        kind: 'format_unavailable',
        uid,
        requestedFormat: preferredFormat,
        availableFormats: downloadable.map((f) => `${f.fileUid}:${f.fileName}`),
        message: `File UID "${explicitFileUid}" was not found on listing ${uid}. Run fab_inspect to list valid fileUid entries.`,
      });
    }
    return ok(exact);
  }

  if (downloadable.length === 0) {
    return err({
      kind: 'format_unavailable',
      uid,
      requestedFormat: preferredFormat,
      availableFormats: [],
      message: `Listing ${uid} has no directly downloadable file entries.`,
    });
  }

  // Prefer direct archives/files over Epic Launcher chunked UE manifests unless user explicitly asks for "ue".
  const directFiles = downloadable.filter((file) => file.downloadKind === 'direct_file');
  const candidateBase = preferredFormat === 'ue' || directFiles.length === 0 ? downloadable : directFiles;

  const formatOrder = FORMAT_FALLBACK_ORDER[preferredFormat];
  const tierOrder = TIER_PREFERENCE_ORDER[preferredTier];

  const matchingFormat =
    preferredFormat === 'any'
      ? candidateBase
      : candidateBase.filter((file) => file.normalizedFormat === preferredFormat);

  if (strictFormat && preferredFormat !== 'any' && matchingFormat.length === 0) {
    const available = [...new Set(downloadable.map((f) => `${f.formatCode}(${f.normalizedFormat})`))];
    return err({
      kind: 'format_unavailable',
      uid,
      requestedFormat: preferredFormat,
      availableFormats: available,
      message: `Listing ${uid} does not provide format "${preferredFormat}". Available: ${available.join(', ')}.`,
    });
  }

  const pool = matchingFormat.length > 0 ? matchingFormat : candidateBase;

  const ranked = [...pool].sort((a, b) => {
    const fmtDiff = formatOrder.indexOf(a.normalizedFormat) - formatOrder.indexOf(b.normalizedFormat);
    if (fmtDiff !== 0) return fmtDiff;

    const tierDiff = tierOrder.indexOf(a.tier) - tierOrder.indexOf(b.tier);
    if (tierDiff !== 0) return tierDiff;

    const sizeA = a.sizeBytes ?? Number.MAX_SAFE_INTEGER;
    const sizeB = b.sizeBytes ?? Number.MAX_SAFE_INTEGER;
    return sizeA - sizeB;
  });

  const best = ranked[0];
  if (!best) {
    return err({
      kind: 'format_unavailable',
      uid,
      requestedFormat: preferredFormat,
      availableFormats: [],
      message: `No downloadable file matched for listing ${uid}.`,
    });
  }

  return ok(best);
}

export function sanitizeSegment(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/\.{2,}/g, '.');
  return cleaned.length > 0 ? cleaned.slice(0, 80) : 'asset';
}

export function buildCacheSlotDir(
  cacheDir: string,
  uid: string,
  formatCode: string,
  tier: QualityTier,
  fileUid?: string,
): string {
  const suffix = fileUid ? `_${sanitizeSegment(fileUid).slice(0, 8)}` : '';
  return join(
    cacheDir,
    'assets',
    sanitizeSegment(uid),
    `${sanitizeSegment(formatCode)}_${sanitizeSegment(tier)}${suffix}`,
  );
}

export interface CacheFilter {
  readonly query?: string;
  readonly uid?: string;
  readonly format?: FormatPreference;
  readonly seller?: string;
}

export function filterCachedAssets(
  records: readonly CachedAssetRecord[],
  filter: CacheFilter,
): CachedAssetRecord[] {
  const q = filter.query?.trim().toLowerCase();
  const seller = filter.seller?.trim().toLowerCase();

  return records.filter((rec) => {
    if (filter.uid && rec.uid !== filter.uid) return false;
    if (filter.format && filter.format !== 'any' && rec.normalizedFormat !== filter.format) return false;
    if (seller && seller !== 'all' && !rec.seller.toLowerCase().includes(seller)) return false;
    if (q && q.length > 0) {
      const hay = `${rec.uid} ${rec.title} ${rec.seller} ${rec.formatCode} ${rec.fileName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
