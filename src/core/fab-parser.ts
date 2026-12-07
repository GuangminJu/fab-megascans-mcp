import type {
  AssetDetail,
  AssetFileOption,
  AssetLicenseOption,
  AssetSummary,
  AuthState,
  FabError,
  FileDownloadKind,
  LibraryItem,
  LibraryPage,
  SearchPage,
} from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import {
  ListingUid,
  SignedDownloadUrl,
  type FormatPreference,
  type QualityTier,
} from '../domain/values.js';
import { buildPublicListingUrl } from './fab-query.js';

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export interface HttpResponseSnapshot {
  readonly status: number;
  readonly contentType: string;
  readonly bodyText: string;
  readonly retryAfterHeader?: string;
}

// Explicitly classifies Cloudflare / login walls so the caller stops and asks the user to verify interactively.
export function detectHttpFailure(
  endpoint: string,
  response: HttpResponseSnapshot,
  uidHint?: string,
): FabError | undefined {
  const ct = response.contentType.toLowerCase();
  const snippet = response.bodyText.slice(0, 1024).toLowerCase();

  const looksLikeCloudflare =
    snippet.includes('cf-turnstile') ||
    snippet.includes('just a moment') ||
    snippet.includes('checking your browser') ||
    snippet.includes('challenge-platform') ||
    snippet.includes('attention required! | cloudflare');

  if (looksLikeCloudflare) {
    return {
      kind: 'verification_required',
      message: `Fab.com returned a human verification challenge on ${endpoint}. Run fab_login so the user can complete verification in the browser window.`,
    };
  }

  if (response.status === 401) {
    return {
      kind: 'auth_required',
      message: `Fab.com session is not authenticated (HTTP 401 on ${endpoint}). Run fab_login to sign in.`,
    };
  }

  if (response.status === 403) {
    if (ct.includes('text/html') || snippet.includes('cloudflare') || snippet.includes('captcha')) {
      return {
        kind: 'verification_required',
        message: `Fab.com blocked the request pending browser verification (HTTP 403 on ${endpoint}). Run fab_login to refresh the browser session.`,
      };
    }
    return {
      kind: 'auth_required',
      message: `Fab.com denied access (HTTP 403 on ${endpoint}). Make sure you are signed in and entitled to this asset.`,
    };
  }

  if (response.status === 429) {
    const retrySeconds = asNumber(response.retryAfterHeader);
    return {
      kind: 'rate_limited',
      retryAfterMs: retrySeconds !== undefined ? Math.max(1000, retrySeconds * 1000) : undefined,
      message: `Fab.com rate-limited the request (HTTP 429 on ${endpoint}). Wait briefly before retrying.`,
    };
  }

  if (response.status === 404) {
    return {
      kind: 'not_found',
      uid: uidHint ?? endpoint,
      message: `Resource not found on Fab.com (HTTP 404 on ${endpoint}).`,
    };
  }

  if (response.status < 200 || response.status >= 300) {
    return {
      kind: 'network_error',
      message: `Fab.com returned HTTP ${response.status} on ${endpoint}.`,
    };
  }

  if (ct.includes('text/html')) {
    return {
      kind: 'verification_required',
      message: `Expected JSON from ${endpoint} but received HTML. The session may have expired or require browser verification.`,
    };
  }

  return undefined;
}

export function normalizeFormatCode(code: string, label: string, fileName: string): FormatPreference {
  const combined = `${code} ${label} ${fileName}`.toLowerCase();
  if (combined.includes('gltf') || combined.includes('.glb')) return 'gltf';
  if (combined.includes('fbx')) return 'fbx';
  if (combined.includes('usd') || combined.includes('.usdz')) return 'usd';
  if (combined.includes('obj')) return 'obj';
  if (combined.includes('blender') || combined.includes('.blend')) return 'blender';
  if (combined.includes('texture-set') || combined.includes('texture set') || combined.includes('textures')) return 'texture';
  if (combined.includes('unreal') || combined.includes('uasset')) return 'ue';
  return 'any';
}

export function inferQualityTier(text: string): QualityTier {
  const lower = text.toLowerCase();
  if (/(?:^|[^a-z])(raw|source|8k|original)(?:$|[^a-z])/.test(lower)) return 'raw';
  if (/(?:^|[^a-z])(high|4k|lod0)(?:$|[^a-z])/.test(lower)) return 'high';
  if (/(?:^|[^a-z])(medium|mid|2k|lod1|lod2)(?:$|[^a-z])/.test(lower)) return 'medium';
  if (/(?:^|[^a-z])(low|1k|lod3|lod4)(?:$|[^a-z])/.test(lower)) return 'low';
  return 'any';
}

function pickThumbnailUrl(raw: JsonRecord): string | undefined {
  const thumbnails = asArray(raw.thumbnails);
  for (const thumb of thumbnails) {
    const thumbObj = asRecord(thumb);
    if (!thumbObj) continue;
    const direct = asString(thumbObj.mediaUrl) ?? asString(thumbObj.url);
    if (direct && direct.startsWith('https://')) return direct;
    const images = asArray(thumbObj.images)
      .map(asRecord)
      .filter((img): img is JsonRecord => img !== undefined)
      .map((img) => ({
        url: asString(img.url),
        width: asNumber(img.width) ?? 0,
      }))
      .filter((img): img is { url: string; width: number } => Boolean(img.url && img.url.startsWith('https://')));

    if (images.length > 0) {
      // Prefer medium-sized preview (~640-1200px) so multimodal agents inspect crisply without huge transfers.
      images.sort((a, b) => Math.abs(a.width - 720) - Math.abs(b.width - 720));
      return images[0]?.url;
    }
  }
  const fallback = asString(raw.thumbnailUrl) ?? asString(raw.coverImageUrl);
  return fallback && fallback.startsWith('https://') ? fallback : undefined;
}

function extractSellerName(raw: JsonRecord): string {
  const user = asRecord(raw.user);
  const publisher = asRecord(raw.publisher);
  return (
    asString(user?.sellerName) ??
    asString(user?.displayName) ??
    asString(user?.username) ??
    asString(publisher?.sellerName) ??
    asString(publisher?.displayName) ??
    asString(publisher?.name) ??
    asString(asRecord(raw.seller)?.name) ??
    asString(raw.sellerName) ??
    'Unknown Seller'
  );
}

function extractCategories(raw: JsonRecord): string[] {
  const result: string[] = [];
  const category = asRecord(raw.category);
  const categorySlug = asString(category?.slug) ?? asString(category?.name);
  if (categorySlug) result.push(categorySlug);

  for (const item of asArray(raw.categories)) {
    const rec = asRecord(item);
    const val = asString(rec?.slug) ?? asString(rec?.name) ?? asString(item);
    if (val && !result.includes(val)) result.push(val);
  }
  return result;
}

function extractTags(raw: JsonRecord): string[] {
  const result: string[] = [];
  for (const item of asArray(raw.tags)) {
    const rec = asRecord(item);
    const val = asString(rec?.slug) ?? asString(rec?.name) ?? asString(item);
    if (val && !result.includes(val)) result.push(val);
  }
  return result;
}

function extractLicenses(raw: JsonRecord): AssetLicenseOption[] {
  const startingPrice = asRecord(raw.startingPrice);
  const startingTierId = asString(startingPrice?.priceTierId);
  const startingAmount = asNumber(startingPrice?.price);

  const licenses: AssetLicenseOption[] = [];
  for (const entry of asArray(raw.licenses)) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const offerId = asString(rec.offerId) ?? asString(rec.offer_id) ?? '';
    const slug = asString(rec.slug) ?? asString(rec.type) ?? 'standard';
    const label = asString(rec.name) ?? asString(rec.label) ?? slug;
    const priceTierObj = asRecord(rec.priceTier);
    const priceTierStr = asString(rec.priceTier);

    let rawPrice =
      asNumber(priceTierObj?.price) ??
      asNumber(rec.price) ??
      asNumber(asRecord(rec.price)?.amount);

    if (rawPrice === undefined && priceTierStr && startingTierId && priceTierStr === startingTierId) {
      rawPrice = startingAmount;
    }

    const priceUsd = rawPrice ?? (raw.isFree === true ? 0 : Number.NaN);
    const isFree = (Number.isFinite(priceUsd) && priceUsd === 0) || rec.isFree === true;

    if (offerId.length > 0) {
      licenses.push({
        offerId,
        slug,
        label,
        priceUsd: Number.isFinite(priceUsd) ? priceUsd : -1,
        isFree,
      });
    }
  }
  return licenses;
}

function extractPriceSummary(raw: JsonRecord, licenses: readonly AssetLicenseOption[]): { isFree: boolean; priceUsd: number } {
  const startingPrice = asRecord(raw.startingPrice);
  const startingAmount =
    asNumber(startingPrice?.price) ??
    asNumber(raw.price) ??
    asNumber(asRecord(raw.priceTier)?.price);

  if (licenses.length > 0) {
    const free = licenses.some((lic) => lic.isFree) || startingAmount === 0;
    const validPrices = licenses.map((lic) => lic.priceUsd).filter((p) => Number.isFinite(p) && p >= 0);
    const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : (startingAmount ?? Number.NaN);
    return { isFree: free, priceUsd: free ? 0 : minPrice };
  }

  if (raw.isFree === true || startingAmount === 0) {
    return { isFree: true, priceUsd: 0 };
  }
  return { isFree: false, priceUsd: startingAmount ?? Number.NaN };
}

export function parseAssetFormatsPayload(payload: unknown): Result<AssetFileOption[], FabError> {
  const items = Array.isArray(payload)
    ? payload
    : asArray(asRecord(payload)?.results ?? asRecord(payload)?.assetFormats);

  const files: AssetFileOption[] = [];
  for (const entry of items) {
    const fmt = asRecord(entry);
    if (!fmt) continue;
    const fmtType = asRecord(fmt.assetFormatType);
    const formatCode =
      asString(fmtType?.code) ??
      asString(fmt.code) ??
      asString(fmt.assetFormatType) ??
      'unknown';
    const formatLabel = asString(fmtType?.name) ?? asString(fmt.name) ?? formatCode;

    const rawFiles = asArray(fmt.files);
    for (const rawFile of rawFiles) {
      const fileRec = asRecord(rawFile);
      if (!fileRec) continue;
      const fileUid = asString(fileRec.uid) ?? asString(fileRec.id);
      if (!fileUid) continue;
      const fileName =
        asString(fileRec.name) ??
        asString(fileRec.filename) ??
        `${formatCode}_${fileUid}`;
      const sizeBytes = asNumber(fileRec.size) ?? asNumber(fileRec.fileSize);
      const sizeMB =
        sizeBytes !== undefined ? Math.round((sizeBytes / (1024 * 1024)) * 100) / 100 : undefined;
      const tierSource = `${asString(fileRec.quality) ?? ''} ${asString(fileRec.tier) ?? ''} ${fileName} ${formatLabel}`;
      const downloadKind: FileDownloadKind =
        formatCode.toLowerCase() === 'unreal-engine' ? 'ue_manifest' : 'direct_file';

      files.push({
        fileUid,
        fileName,
        sizeBytes,
        sizeMB,
        formatCode,
        formatLabel,
        normalizedFormat: normalizeFormatCode(formatCode, formatLabel, fileName),
        tier: inferQualityTier(tierSource),
        downloadKind,
      });
    }
  }

  return ok(files);
}

export function parseSearchResponse(payload: unknown): Result<SearchPage, FabError> {
  const root = asRecord(payload);
  if (!root) {
    return err({ kind: 'parse_error', endpoint: '/i/listings/search', message: 'Search response is not a JSON object.' });
  }

  const rawResults = asArray(root.results ?? root.listings ?? root.items);
  const items: AssetSummary[] = [];

  for (const entry of rawResults) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const rawUid = asString(rec.uid) ?? asString(rec.id);
    if (!rawUid) continue;
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) continue;

    const licenses = extractLicenses(rec);
    const pricing = extractPriceSummary(rec, licenses);

    items.push({
      uid: uid.value,
      title: asString(rec.title) ?? asString(rec.name) ?? rawUid,
      seller: extractSellerName(rec),
      listingType: asString(rec.listingType) ?? asString(rec.listing_type) ?? 'unknown',
      categories: extractCategories(rec),
      isFree: pricing.isFree,
      priceUsd: Number.isFinite(pricing.priceUsd) ? pricing.priceUsd : -1,
      thumbnailUrl: pickThumbnailUrl(rec),
      listingUrl: buildPublicListingUrl(rawUid),
    });
  }

  const cursors = asRecord(root.cursors);
  const nextCursor = asString(cursors?.next) ?? asString(root.nextCursor) ?? extractCursorFromUrl(asString(root.next));
  const countHint = asNumber(root.count) ?? asNumber(root.total);

  return ok({ items, nextCursor, countHint });
}

function extractCursorFromUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://') && !rawUrl.startsWith('/')) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl, 'https://www.fab.com');
    return parsed.searchParams.get('cursor') ?? undefined;
  } catch {
    return undefined;
  }
}

function extractOwnershipFromState(uid: string, statePayload: unknown): boolean {
  if (Array.isArray(statePayload)) {
    for (const entry of statePayload) {
      const rec = asRecord(entry);
      if (!rec) continue;
      if (asString(rec.uid) === uid && rec.acquired === true) return true;
    }
    return false;
  }
  const stateRec = asRecord(statePayload);
  return stateRec?.acquired === true || stateRec?.inLibrary === true;
}

export function parseListingDetail(
  payload: unknown,
  formatsPayload?: unknown,
  statePayload?: unknown,
): Result<AssetDetail, FabError> {
  const rec = asRecord(payload);
  if (!rec) {
    return err({ kind: 'parse_error', endpoint: '/i/listings/{uid}', message: 'Listing detail response is not a JSON object.' });
  }

  const rawUid = asString(rec.uid) ?? asString(rec.id);
  if (!rawUid) {
    return err({ kind: 'parse_error', endpoint: '/i/listings/{uid}', message: 'Listing detail is missing uid.' });
  }
  const uid = ListingUid.parse(rawUid);
  if (!uid.ok) {
    return err({ kind: 'parse_error', endpoint: '/i/listings/{uid}', message: `Invalid listing uid "${rawUid}".` });
  }

  const licenses = extractLicenses(rec);
  const pricing = extractPriceSummary(rec, licenses);

  const isOwned =
    rec.acquired === true ||
    rec.isAcquired === true ||
    rec.inLibrary === true ||
    extractOwnershipFromState(rawUid, statePayload) ||
    Boolean(asRecord(rec.userAccess)?.acquired);

  const rawFormats = formatsPayload !== undefined ? formatsPayload : rec.assetFormats;
  const parsedFormats = rawFormats !== undefined ? parseAssetFormatsPayload(rawFormats) : ok<AssetFileOption[]>([]);
  const files = parsedFormats.ok ? parsedFormats.value : [];

  const technicalSpecs = asRecord(rec.assetFormats);
  const rawDescription = asString(rec.description) ?? '';
  const plainDescription = rawDescription.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  return ok({
    uid: uid.value,
    title: asString(rec.title) ?? asString(rec.name) ?? rawUid,
    description: plainDescription.slice(0, 800),
    seller: extractSellerName(rec),
    listingType: asString(rec.listingType) ?? asString(rec.listing_type) ?? 'unknown',
    categories: extractCategories(rec),
    tags: extractTags(rec),
    isOwned,
    isFree: pricing.isFree,
    lowestPriceUsd: Number.isFinite(pricing.priceUsd) ? pricing.priceUsd : -1,
    licenses,
    files,
    thumbnailUrl: pickThumbnailUrl(rec),
    listingUrl: buildPublicListingUrl(rawUid),
    polyCount: asNumber(rec.triangleCount) ?? asNumber(rec.faceCount) ?? asNumber(technicalSpecs?.triangleCount),
    vertexCount: asNumber(rec.vertexCount) ?? asNumber(technicalSpecs?.vertexCount),
  });
}

export function parseLibraryResponse(payload: unknown): Result<LibraryPage, FabError> {
  const root = asRecord(payload);
  if (!root) {
    return err({ kind: 'parse_error', endpoint: '/i/library/search', message: 'Library response is not a JSON object.' });
  }

  const items: LibraryItem[] = [];
  for (const entry of asArray(root.results)) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const listing = asRecord(rec.listing) ?? rec;
    const rawUid = asString(listing.uid) ?? asString(rec.uid);
    if (!rawUid) continue;
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) continue;

    const availableFormats: string[] = [];
    for (const fmt of asArray(listing.assetFormats)) {
      const fmtRec = asRecord(fmt);
      const code = asString(asRecord(fmtRec?.assetFormatType)?.code) ?? asString(fmtRec?.code);
      if (code && !availableFormats.includes(code)) {
        availableFormats.push(code);
      }
    }

    items.push({
      uid: uid.value,
      title: asString(listing.title) ?? asString(listing.name) ?? rawUid,
      seller: extractSellerName(listing),
      listingType: asString(listing.listingType) ?? asString(listing.listing_type) ?? 'unknown',
      acquiredAt: asString(rec.createdAt),
      availableFormats,
      thumbnailUrl: pickThumbnailUrl(listing),
      listingUrl: buildPublicListingUrl(rawUid),
    });
  }

  const cursors = asRecord(root.cursors);
  const nextCursor = asString(cursors?.next) ?? extractCursorFromUrl(asString(root.next));
  return ok({ items, nextCursor });
}

export function parseDownloadInfo(
  payload: unknown,
  endpoint: string,
  uidHint = '',
  fileNameHint = '',
): Result<SignedDownloadUrl, FabError> {
  const rec = asRecord(payload);
  if (!rec) {
    return err({ kind: 'parse_error', endpoint, message: 'download-info response is not a JSON object.' });
  }

  for (const item of asArray(rec.downloadInfo)) {
    const itemRec = asRecord(item);
    if (!itemRec) continue;
    const assetFormat = asString(itemRec.assetFormat) ?? '';
    const hasChunkDist = asArray(itemRec.distributionPointBaseUrls).length > 0;
    if (hasChunkDist || assetFormat.includes('unreal-engine')) {
      return err({
        kind: 'ue_manifest_unsupported',
        uid: uidHint,
        fileName: fileNameHint,
        message: `File "${fileNameHint || endpoint}" uses Epic's chunked Unreal Engine manifest format (distributionPointBaseUrls), which requires Epic Games Launcher or the Unreal Engine Fab plugin rather than direct archive download. Run fab_inspect to pick a direct archive format such as gltf, fbx, obj, usd, blender, or texture.`,
      });
    }
  }

  const candidates: string[] = [];
  const direct = asString(rec.downloadUrl) ?? asString(rec.url);
  if (direct) candidates.push(direct);

  for (const item of asArray(rec.downloadInfo ?? rec.downloads ?? rec.urls)) {
    const itemRec = asRecord(item);
    const url = asString(itemRec?.downloadUrl) ?? asString(itemRec?.url) ?? asString(item);
    if (url) candidates.push(url);
  }

  for (const candidate of candidates) {
    const parsed = SignedDownloadUrl.parse(candidate);
    if (parsed.ok) return parsed;
  }

  return err({
    kind: 'parse_error',
    endpoint,
    message: 'No valid HTTPS signed download URL found in download-info response.',
  });
}

export function parseAuthUserPayload(payload: unknown): AuthState {
  const rec = asRecord(payload);
  if (!rec) {
    return { status: 'unauthenticated', reason: 'Empty or invalid user profile response.' };
  }

  const accountId = asString(rec.uid) ?? asString(rec.id) ?? asString(rec.accountId) ?? asString(rec.epicAccountId);
  const accountName =
    asString(rec.displayName) ??
    asString(rec.username) ??
    asString(rec.sellerName) ??
    asString(rec.email);

  if (accountId || accountName) {
    return { status: 'authenticated', accountId, accountName };
  }
  return { status: 'unauthenticated', reason: 'User session is anonymous.' };
}
