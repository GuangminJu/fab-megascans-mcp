import type { LibraryQuery, SearchQuery } from '../domain/fab-types.js';
import type { ListingUid } from '../domain/values.js';

export const FAB_ORIGIN = 'https://www.fab.com';

export function buildSearchPath(query: SearchQuery): string {
  const params = new URLSearchParams();
  params.set('currency', 'USD');

  if (query.query && query.query.trim().length > 0) {
    params.set('q', query.query.trim());
  }
  if (query.seller.kind === 'seller') {
    params.set('seller', query.seller.name);
  }
  if (query.listingType !== 'all') {
    params.set('listing_types', query.listingType);
  }
  if (query.categories.length > 0) {
    params.set('categories', query.categories.join(','));
  }
  if (query.tags.length > 0) {
    params.set('tags', query.tags.join(','));
  }
  if (query.freeOnly) {
    params.set('is_free', '1');
  }
  if (query.sortBy && query.sortBy.trim().length > 0) {
    params.set('sort_by', query.sortBy.trim());
  }
  if (query.cursor && query.cursor.trim().length > 0) {
    params.set('cursor', query.cursor.trim());
  }
  if (query.limit > 0) {
    params.set('count', String(query.limit));
  }

  return `/i/listings/search?${params.toString()}`;
}

export function buildListingDetailPath(uid: ListingUid): string {
  return `/i/listings/${encodeURIComponent(uid.toString())}`;
}

export function buildAssetFormatsPath(uid: ListingUid): string {
  return `/i/listings/${encodeURIComponent(uid.toString())}/asset-formats`;
}

export function buildListingsStatesPath(uid: ListingUid): string {
  const params = new URLSearchParams();
  params.set('listing_ids', uid.toString());
  return `/i/users/me/listings-states?${params.toString()}`;
}

export function buildLibrarySearchPath(query: LibraryQuery): string {
  const params = new URLSearchParams();
  params.set('sort_by', query.sortBy && query.sortBy.trim().length > 0 ? query.sortBy.trim() : '-createdAt');
  if (query.query && query.query.trim().length > 0) {
    params.set('q', query.query.trim());
  }
  if (query.cursor && query.cursor.trim().length > 0) {
    params.set('cursor', query.cursor.trim());
  }
  if (query.limit > 0) {
    params.set('count', String(query.limit));
  }
  return `/i/library/search?${params.toString()}`;
}

export function buildAddToLibraryPath(uid: ListingUid): string {
  return `/i/listings/${encodeURIComponent(uid.toString())}/add-to-library`;
}

export function buildDownloadInfoPath(uid: ListingUid, formatCode: string, fileUid: string): string {
  return `/i/listings/${encodeURIComponent(uid.toString())}/asset-formats/${encodeURIComponent(formatCode)}/files/${encodeURIComponent(fileUid)}/download-info`;
}

export function buildPublicListingUrl(uid: string): string {
  return `${FAB_ORIGIN}/listings/${encodeURIComponent(uid)}`;
}
