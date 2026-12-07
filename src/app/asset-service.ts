import { rmSync } from 'node:fs';
import { extname, join } from 'node:path';
import {
  evaluateEntitlement,
  sanitizeSegment,
  selectAssetFile,
  type CacheFilter,
} from '../core/asset-selector.js';
import type { AppConfig } from '../domain/config.js';
import type {
  AssetDetail,
  AuthState,
  CachedAssetRecord,
  DownloadOutcome,
  FabError,
  LibraryPage,
  SearchPage,
} from '../domain/fab-types.js';
import { assertNever, err, ok, type Result } from '../domain/result.js';
import {
  FileUid,
  ListingUid,
  parseFormatPreference,
  parseListingTypeWithAlias,
  parseQualityTier,
  parseSellerFilter,
  SafeDirPath,
  type ValueError,
} from '../domain/values.js';
import { DefaultArchiveDownloader, type ArchiveDownloader } from '../infra/archive-downloader.js';
import { CacheStore } from '../infra/cache-store.js';
import type { FabGateway } from '../infra/fab-gateway.js';

export type AppError = FabError | ValueError;

export interface SearchRequest {
  readonly query?: string;
  readonly seller?: string;
  readonly listingType?: string;
  readonly categories?: readonly string[];
  readonly tags?: readonly string[];
  readonly freeOnly?: boolean;
  readonly limit?: number;
  readonly cursor?: string;
  readonly sortBy?: string;
  readonly fetchThumbnails?: boolean;
}

export interface SearchResultItem {
  readonly uid: string;
  readonly title: string;
  readonly seller: string;
  readonly listingType: string;
  readonly categories: readonly string[];
  readonly isFree: boolean;
  readonly priceUsd: number;
  readonly thumbnailUrl?: string;
  readonly localThumbnailPath?: string;
  readonly listingUrl: string;
}

export interface SearchResponse {
  readonly items: readonly SearchResultItem[];
  readonly nextCursor?: string;
  readonly countHint?: number;
}

export interface InspectResponse {
  readonly asset: AssetDetail;
  readonly entitlement: 'already_owned' | 'free' | 'paid';
  readonly localThumbnailPath?: string;
}

export interface LibraryRequest {
  readonly query?: string;
  readonly limit?: number;
  readonly cursor?: string;
  readonly sortBy?: string;
  readonly fetchThumbnails?: boolean;
}

export interface LibraryResultItem {
  readonly uid: string;
  readonly title: string;
  readonly seller: string;
  readonly listingType: string;
  readonly acquiredAt?: string;
  readonly availableFormats: readonly string[];
  readonly thumbnailUrl?: string;
  readonly localThumbnailPath?: string;
  readonly listingUrl: string;
}

export interface LibraryResponse {
  readonly items: readonly LibraryResultItem[];
  readonly nextCursor?: string;
}

export interface DownloadRequest {
  readonly uid: string;
  readonly fileUid?: string;
  readonly format?: string;
  readonly tier?: string;
  readonly strictFormat?: boolean;
  readonly outputDir?: string;
  readonly keepArchive?: boolean;
  readonly forceRedownload?: boolean;
}

export interface AssetServiceDeps {
  readonly config: AppConfig;
  readonly gateway: FabGateway;
  readonly cache?: CacheStore;
  readonly downloader?: ArchiveDownloader;
  readonly nowIso?: () => string;
}

function thumbnailFilePath(thumbnailDir: string, uid: string, thumbnailUrl: string): string {
  let ext = '.jpg';
  try {
    const parsedExt = extname(new URL(thumbnailUrl).pathname).toLowerCase();
    if (parsedExt === '.png' || parsedExt === '.webp' || parsedExt === '.jpeg' || parsedExt === '.jpg') {
      ext = parsedExt;
    }
  } catch {
    // Keep .jpg fallback.
  }
  return join(thumbnailDir, `${sanitizeSegment(uid)}${ext}`);
}

export class AssetService {
  readonly #config: AppConfig;
  readonly #gateway: FabGateway;
  readonly #cache: CacheStore;
  readonly #downloader: ArchiveDownloader;
  readonly #nowIso: () => string;

  constructor(deps: AssetServiceDeps) {
    this.#config = deps.config;
    this.#gateway = deps.gateway;
    this.#cache = deps.cache ?? new CacheStore(deps.config.cacheDir.toString());
    this.#downloader = deps.downloader ?? new DefaultArchiveDownloader();
    this.#nowIso = deps.nowIso ?? (() => new Date().toISOString());
  }

  authStatus(): Promise<Result<AuthState, AppError>> {
    return this.#gateway.checkAuthStatus();
  }

  login(timeoutMs?: number): Promise<Result<AuthState, AppError>> {
    return this.#gateway.interactiveLogin(timeoutMs);
  }

  syncFromExtension(options: { readonly timeoutMs?: number; readonly onListening?: (port: number) => void } = {}): Promise<
    Result<{ readonly port: number; readonly auth: AuthState; readonly syncedCookieCount: number }, AppError>
  > {
    return this.#gateway.waitForExtensionSync(options);
  }

  syncBrowserSession(options: { readonly cdpUrl?: string; readonly timeoutMs?: number } = {}): Promise<
    Result<{ readonly browser: string; readonly auth: AuthState; readonly syncedCookieCount: number }, AppError>
  > {
    return this.#gateway.syncFromRunningBrowser(options);
  }

  importSession(rawText: string): Promise<
    Result<{ readonly auth: AuthState; readonly syncedCookieCount: number }, AppError>
  > {
    return this.#gateway.importSessionFromText(rawText);
  }

  async search(raw: SearchRequest): Promise<Result<SearchResponse, AppError>> {
    const seller = parseSellerFilter(raw.seller);
    if (!seller.ok) return seller;

    const listingType = parseListingTypeWithAlias(raw.listingType);
    if (!listingType.ok) return listingType;

    const limit = Math.min(Math.max(raw.limit ?? 12, 1), 24);
    const categories = (raw.categories ?? []).map((c) => c.trim()).filter((c) => c.length > 0);
    if (listingType.value.impliedCategory && !categories.includes(listingType.value.impliedCategory)) {
      categories.push(listingType.value.impliedCategory);
    }
    const tags = (raw.tags ?? []).map((t) => t.trim()).filter((t) => t.length > 0);

    const page: Result<SearchPage, FabError> = await this.#gateway.search({
      query: raw.query,
      seller: seller.value,
      listingType: listingType.value.listingType,
      categories,
      tags,
      freeOnly: raw.freeOnly ?? true,
      limit,
      cursor: raw.cursor,
      sortBy: raw.sortBy,
    });
    if (!page.ok) return page;

    const items: SearchResultItem[] = [];
    for (const item of page.value.items.slice(0, limit)) {
      let localThumbnailPath: string | undefined;
      if (raw.fetchThumbnails && item.thumbnailUrl) {
        const dest = thumbnailFilePath(
          this.#config.thumbnailDir.toString(),
          item.uid.toString(),
          item.thumbnailUrl,
        );
        const saved = await this.#gateway.downloadThumbnail(item.thumbnailUrl, dest);
        if (saved.ok) localThumbnailPath = saved.value;
      }

      items.push({
        uid: item.uid.toString(),
        title: item.title,
        seller: item.seller,
        listingType: item.listingType,
        categories: item.categories,
        isFree: item.isFree,
        priceUsd: item.priceUsd,
        thumbnailUrl: item.thumbnailUrl,
        localThumbnailPath,
        listingUrl: item.listingUrl,
      });
    }

    return ok({
      items,
      nextCursor: page.value.nextCursor,
      countHint: page.value.countHint,
    });
  }

  async searchLibrary(raw: LibraryRequest = {}): Promise<Result<LibraryResponse, AppError>> {
    const limit = Math.min(Math.max(raw.limit ?? 20, 1), 50);
    const page: Result<LibraryPage, FabError> = await this.#gateway.searchLibrary({
      query: raw.query,
      limit,
      cursor: raw.cursor,
      sortBy: raw.sortBy,
    });
    if (!page.ok) return page;

    const items: LibraryResultItem[] = [];
    for (const item of page.value.items.slice(0, limit)) {
      let localThumbnailPath: string | undefined;
      if (raw.fetchThumbnails && item.thumbnailUrl) {
        const dest = thumbnailFilePath(
          this.#config.thumbnailDir.toString(),
          item.uid.toString(),
          item.thumbnailUrl,
        );
        const saved = await this.#gateway.downloadThumbnail(item.thumbnailUrl, dest);
        if (saved.ok) localThumbnailPath = saved.value;
      }

      items.push({
        uid: item.uid.toString(),
        title: item.title,
        seller: item.seller,
        listingType: item.listingType,
        acquiredAt: item.acquiredAt,
        availableFormats: item.availableFormats,
        thumbnailUrl: item.thumbnailUrl,
        localThumbnailPath,
        listingUrl: item.listingUrl,
      });
    }

    return ok({ items, nextCursor: page.value.nextCursor });
  }

  async inspect(rawUid: string, fetchThumbnail = true): Promise<Result<InspectResponse, AppError>> {
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) return uid;

    const detail = await this.#gateway.getAssetDetail(uid.value);
    if (!detail.ok) return detail;

    let localThumbnailPath: string | undefined;
    if (fetchThumbnail && detail.value.thumbnailUrl) {
      const dest = thumbnailFilePath(
        this.#config.thumbnailDir.toString(),
        uid.value.toString(),
        detail.value.thumbnailUrl,
      );
      const saved = await this.#gateway.downloadThumbnail(detail.value.thumbnailUrl, dest);
      if (saved.ok) localThumbnailPath = saved.value;
    }

    const decision = evaluateEntitlement(detail.value);
    const entitlement =
      decision.kind === 'already_owned'
        ? 'already_owned'
        : decision.kind === 'blocked_paid'
          ? 'paid'
          : 'free';

    return ok({
      asset: detail.value,
      entitlement,
      localThumbnailPath,
    });
  }

  async download(raw: DownloadRequest): Promise<Result<DownloadOutcome, AppError>> {
    const uid = ListingUid.parse(raw.uid);
    if (!uid.ok) return uid;

    let explicitFileUid: FileUid | undefined;
    if (raw.fileUid !== undefined && raw.fileUid.trim().length > 0) {
      const parsedFile = FileUid.parse(raw.fileUid);
      if (!parsedFile.ok) return parsedFile;
      explicitFileUid = parsedFile.value;
    }

    const preferredFormat = parseFormatPreference(raw.format);
    if (!preferredFormat.ok) return preferredFormat;

    const preferredTier = parseQualityTier(raw.tier);
    if (!preferredTier.ok) return preferredTier;

    let outputDir: SafeDirPath | undefined;
    if (raw.outputDir !== undefined && raw.outputDir.trim().length > 0) {
      const parsedDir = SafeDirPath.parse(raw.outputDir);
      if (!parsedDir.ok) return parsedDir;
      outputDir = parsedDir.value;
    }

    // 1. Reuse local cache when available.
    if (!raw.forceRedownload) {
      const cached = this.#cache.findCached(
        uid.value.toString(),
        preferredFormat.value,
        preferredTier.value,
        explicitFileUid?.toString(),
      );
      if (!cached.ok) return cached;

      if (cached.value) {
        let copiedToDir: string | undefined;
        if (outputDir) {
          const copied = this.#cache.copyToOutput(cached.value, outputDir.toString());
          if (!copied.ok) return copied;
          copiedToDir = copied.value;
        }
        return ok({
          fromCache: true,
          claimedFreeLicense: false,
          record: cached.value,
          copiedToDir,
        });
      }
    }

    // 2. Verify listing metadata and entitlement safety (never buy paid items).
    const detail = await this.#gateway.getAssetDetail(uid.value);
    if (!detail.ok) return detail;

    const entitlement = evaluateEntitlement(detail.value);
    let claimedFreeLicense = false;

    switch (entitlement.kind) {
      case 'already_owned':
      case 'free_direct':
        break;
      case 'claim_free': {
        const claimed = await this.#gateway.claimFreeAsset(uid.value, entitlement.offerId);
        if (!claimed.ok) return claimed;
        claimedFreeLicense = true;
        break;
      }
      case 'blocked_paid':
        return err({
          kind: 'paid_asset_blocked',
          uid: uid.value.toString(),
          title: detail.value.title,
          priceUsd: entitlement.priceUsd,
          message: `Refused to acquire paid asset "${detail.value.title}" (${uid.value.toString()}, price=$${entitlement.priceUsd}). Only free or already-owned Fab assets are downloadable.`,
        });
      default:
        assertNever(entitlement);
    }

    let files = detail.value.files;
    if (files.length === 0) {
      const refetched = await this.#gateway.fetchAssetFormats(uid.value);
      if (refetched.ok) files = refetched.value;
    }

    const chosen = selectAssetFile(
      uid.value.toString(),
      files,
      preferredFormat.value,
      preferredTier.value,
      raw.strictFormat ?? false,
      explicitFileUid?.toString(),
    );
    if (!chosen.ok) return chosen;

    // 3. Resolve signed CDN download URL.
    const signedUrl = await this.#gateway.resolveDownloadUrl(
      uid.value,
      chosen.value.formatCode,
      chosen.value.fileUid,
      chosen.value.fileName,
    );
    if (!signedUrl.ok) return signedUrl;

    // 4. Prepare inside staging directory (download + extract) before committing atomically.
    const staging = this.#cache.createStagingDir(uid.value.toString());
    if (!staging.ok) return staging;

    const stagingDir = staging.value;
    try {
      const safeFileName = sanitizeSegment(chosen.value.fileName);
      const archiveStagingPath = join(stagingDir, safeFileName);

      const downloaded = await this.#downloader.download(
        signedUrl.value,
        archiveStagingPath,
        this.#config.requestTimeoutMs,
      );
      if (!downloaded.ok) {
        rmSync(stagingDir, { recursive: true, force: true });
        return downloaded;
      }

      const filesDir = join(stagingDir, 'files');
      const extracted = await this.#downloader.extractIfZip(downloaded.value.path, filesDir);
      if (!extracted.ok) {
        rmSync(stagingDir, { recursive: true, force: true });
        return extracted;
      }

      const wasZip = extracted.value.length > 0;
      const keepArchive = raw.keepArchive ?? !wasZip;
      if (wasZip && !keepArchive) {
        rmSync(downloaded.value.path, { force: true });
      }

      const finalSlotDir = this.#cache.slotDir(
        uid.value.toString(),
        chosen.value.formatCode,
        chosen.value.tier,
        chosen.value.fileUid,
      );
      const record: CachedAssetRecord = {
        uid: uid.value.toString(),
        fileUid: chosen.value.fileUid,
        title: detail.value.title,
        seller: detail.value.seller,
        formatCode: chosen.value.formatCode,
        normalizedFormat: chosen.value.normalizedFormat,
        tier: chosen.value.tier,
        fileName: downloaded.value.suggestedFileName ?? chosen.value.fileName,
        assetDir: finalSlotDir,
        archivePath: keepArchive ? join(finalSlotDir, safeFileName) : undefined,
        extractedFiles: wasZip
          ? extracted.value.map((rel) => `files/${rel}`)
          : [safeFileName],
        sizeBytes: downloaded.value.sizeBytes,
        sha256: downloaded.value.sha256,
        downloadedAt: this.#nowIso(),
        listingUrl: detail.value.listingUrl,
      };

      const committed = this.#cache.commitPrepared(stagingDir, record);
      if (!committed.ok) {
        rmSync(stagingDir, { recursive: true, force: true });
        return committed;
      }

      let copiedToDir: string | undefined;
      if (outputDir) {
        const copied = this.#cache.copyToOutput(committed.value, outputDir.toString());
        if (!copied.ok) return copied;
        copiedToDir = copied.value;
      }

      return ok({
        fromCache: false,
        claimedFreeLicense,
        record: committed.value,
        copiedToDir,
      });
    } catch (error) {
      rmSync(stagingDir, { recursive: true, force: true });
      return err({
        kind: 'io_error',
        message: `Unexpected error during asset staging: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  listCache(raw: {
    readonly query?: string;
    readonly uid?: string;
    readonly format?: string;
    readonly seller?: string;
  } = {}): Result<readonly CachedAssetRecord[], AppError> {
    let format = undefined;
    if (raw.format !== undefined && raw.format.trim().length > 0) {
      const parsed = parseFormatPreference(raw.format);
      if (!parsed.ok) return parsed;
      format = parsed.value;
    }

    const filter: CacheFilter = {
      query: raw.query,
      uid: raw.uid,
      format,
      seller: raw.seller,
    };
    return this.#cache.list(filter);
  }

  close(): Promise<void> {
    return this.#gateway.close();
  }
}

export function formatAppError(error: AppError): { readonly code: string; readonly message: string; readonly action?: string } {
  switch (error.kind) {
    case 'auth_required':
      return {
        code: 'AUTH_REQUIRED',
        message: error.message,
        action: 'Click "Sync Fab Session" in the Fab & Megascans MCP browser extension (or run `fab-megascans login`).',
      };
    case 'verification_required':
      return {
        code: 'VERIFICATION_REQUIRED',
        message: error.message,
        action: 'Open https://www.fab.com/ in Chrome/Edge to complete verification, then click "Sync Fab Session" in the browser extension.',
      };
    case 'rate_limited':
      return {
        code: 'RATE_LIMITED',
        message: error.message,
        action: error.retryAfterMs
          ? `Wait ${Math.ceil(error.retryAfterMs / 1000)} seconds before retrying.`
          : 'Wait a few seconds and retry at a slower pace.',
      };
    case 'not_found':
      return { code: 'NOT_FOUND', message: error.message };
    case 'paid_asset_blocked':
      return {
        code: 'PAID_ASSET_BLOCKED',
        message: error.message,
        action: 'Pick a free asset or ask the user to purchase it directly on fab.com first.',
      };
    case 'format_unavailable':
      return {
        code: 'FORMAT_UNAVAILABLE',
        message: error.message,
        action: `Retry with format="any" or one of: ${error.availableFormats.join(', ') || 'none'}.`,
      };
    case 'ue_manifest_unsupported':
      return {
        code: 'UE_MANIFEST_UNSUPPORTED',
        message: error.message,
        action: 'Call fab_inspect and choose a direct_file format (gltf, fbx, obj, usd, blender, or texture) or use Epic Games Launcher for chunked UE manifests.',
      };
    case 'browser_unavailable':
      return {
        code: 'BROWSER_UNAVAILABLE',
        message: error.message,
        action: 'Install Google Chrome or Microsoft Edge, or set FAB_BROWSER_PATH.',
      };
    case 'browser_timeout':
      return { code: 'BROWSER_TIMEOUT', message: error.message };
    case 'network_error':
      return { code: 'NETWORK_ERROR', message: error.message };
    case 'parse_error':
      return { code: 'PARSE_ERROR', message: error.message };
    case 'io_error':
      return { code: 'IO_ERROR', message: error.message };
    case 'invalid_listing_uid':
      return { code: 'INVALID_INPUT', message: `Invalid Fab listing UID or URL: "${error.input}".` };
    case 'invalid_file_uid':
      return { code: 'INVALID_INPUT', message: `Invalid Fab file UID: "${error.input}".` };
    case 'invalid_seller':
      return { code: 'INVALID_INPUT', message: `Invalid seller filter: "${error.input}".` };
    case 'invalid_listing_type':
      return { code: 'INVALID_INPUT', message: `Invalid listing type: "${error.input}".` };
    case 'invalid_format':
      return { code: 'INVALID_INPUT', message: `Invalid format preference: "${error.input}".` };
    case 'invalid_quality_tier':
      return { code: 'INVALID_INPUT', message: `Invalid quality tier: "${error.input}".` };
    case 'invalid_dir_path':
      return { code: 'INVALID_INPUT', message: `Invalid directory path: "${error.input}".` };
    case 'invalid_csrf_token':
      return { code: 'AUTH_REQUIRED', message: 'Session CSRF token is missing or invalid.' };
    case 'invalid_download_url':
      return { code: 'PARSE_ERROR', message: 'Fab returned an invalid download URL.' };
    default:
      assertNever(error);
  }
}
