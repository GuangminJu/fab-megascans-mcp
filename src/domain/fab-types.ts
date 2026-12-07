import type { FormatPreference, ListingType, ListingUid, QualityTier, SellerFilter } from './values.js';

export type AuthState =
  | { readonly status: 'authenticated'; readonly accountName?: string; readonly accountId?: string }
  | { readonly status: 'unauthenticated'; readonly reason: string }
  | { readonly status: 'verification_required'; readonly reason: string };

export interface SearchQuery {
  readonly query?: string;
  readonly seller: SellerFilter;
  readonly listingType: ListingType;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly freeOnly: boolean;
  readonly limit: number;
  readonly cursor?: string;
  readonly sortBy?: string;
}

export interface AssetSummary {
  readonly uid: ListingUid;
  readonly title: string;
  readonly seller: string;
  readonly listingType: string;
  readonly categories: readonly string[];
  readonly isFree: boolean;
  readonly priceUsd: number;
  readonly thumbnailUrl?: string;
  readonly listingUrl: string;
}

export interface SearchPage {
  readonly items: readonly AssetSummary[];
  readonly nextCursor?: string;
  readonly countHint?: number;
}

export interface AssetLicenseOption {
  readonly offerId: string;
  readonly slug: string;
  readonly label: string;
  readonly priceUsd: number;
  readonly isFree: boolean;
}

export type FileDownloadKind = 'direct_file' | 'ue_manifest';

export interface AssetFileOption {
  readonly fileUid: string;
  readonly fileName: string;
  readonly sizeBytes?: number;
  readonly sizeMB?: number;
  readonly formatCode: string;
  readonly formatLabel: string;
  readonly normalizedFormat: FormatPreference;
  readonly tier: QualityTier;
  readonly downloadKind: FileDownloadKind;
}

export interface LibraryQuery {
  readonly query?: string;
  readonly limit: number;
  readonly cursor?: string;
  readonly sortBy?: string;
}

export interface LibraryItem {
  readonly uid: ListingUid;
  readonly title: string;
  readonly seller: string;
  readonly listingType: string;
  readonly acquiredAt?: string;
  readonly availableFormats: readonly string[];
  readonly thumbnailUrl?: string;
  readonly listingUrl: string;
}

export interface LibraryPage {
  readonly items: readonly LibraryItem[];
  readonly nextCursor?: string;
}

export interface AssetDetail {
  readonly uid: ListingUid;
  readonly title: string;
  readonly description: string;
  readonly seller: string;
  readonly listingType: string;
  readonly categories: readonly string[];
  readonly tags: readonly string[];
  readonly isOwned: boolean;
  readonly isFree: boolean;
  readonly lowestPriceUsd: number;
  readonly licenses: readonly AssetLicenseOption[];
  readonly files: readonly AssetFileOption[];
  readonly thumbnailUrl?: string;
  readonly listingUrl: string;
  readonly polyCount?: number;
  readonly vertexCount?: number;
}

export interface CachedAssetRecord {
  readonly uid: string;
  readonly fileUid?: string;
  readonly title: string;
  readonly seller: string;
  readonly formatCode: string;
  readonly normalizedFormat: FormatPreference;
  readonly tier: QualityTier;
  readonly fileName: string;
  readonly assetDir: string;
  readonly archivePath?: string;
  readonly extractedFiles: readonly string[];
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly downloadedAt: string;
  readonly listingUrl: string;
}

export type FabError =
  | { readonly kind: 'auth_required'; readonly message: string }
  | { readonly kind: 'verification_required'; readonly message: string }
  | { readonly kind: 'rate_limited'; readonly retryAfterMs?: number; readonly message: string }
  | { readonly kind: 'not_found'; readonly uid: string; readonly message: string }
  | { readonly kind: 'paid_asset_blocked'; readonly uid: string; readonly title: string; readonly priceUsd: number; readonly message: string }
  | { readonly kind: 'format_unavailable'; readonly uid: string; readonly requestedFormat: FormatPreference; readonly availableFormats: readonly string[]; readonly message: string }
  | { readonly kind: 'ue_manifest_unsupported'; readonly uid: string; readonly fileName: string; readonly message: string }
  | { readonly kind: 'browser_unavailable'; readonly message: string }
  | { readonly kind: 'browser_timeout'; readonly message: string }
  | { readonly kind: 'network_error'; readonly message: string }
  | { readonly kind: 'parse_error'; readonly endpoint: string; readonly message: string }
  | { readonly kind: 'io_error'; readonly message: string };

export interface DownloadOutcome {
  readonly fromCache: boolean;
  readonly claimedFreeLicense: boolean;
  readonly record: CachedAssetRecord;
  readonly copiedToDir?: string;
}
