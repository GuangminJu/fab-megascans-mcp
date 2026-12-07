import { resolve } from 'node:path';
import { err, ok, type Result } from './result.js';

const INSPECT_CUSTOM = Symbol.for('nodejs.util.inspect.custom');
const LISTING_UID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,127}$/;

export const DEFAULT_SELLER = 'Quixel Megascans';

export type ValueError =
  | { readonly kind: 'invalid_listing_uid'; readonly input: string }
  | { readonly kind: 'invalid_file_uid'; readonly input: string }
  | { readonly kind: 'invalid_seller'; readonly input: string }
  | { readonly kind: 'invalid_listing_type'; readonly input: string }
  | { readonly kind: 'invalid_format'; readonly input: string }
  | { readonly kind: 'invalid_quality_tier'; readonly input: string }
  | { readonly kind: 'invalid_dir_path'; readonly input: string }
  | { readonly kind: 'invalid_csrf_token' }
  | { readonly kind: 'invalid_download_url' };

export class ListingUid {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static parse(raw: string): Result<ListingUid, ValueError> {
    const trimmed = raw.trim();
    const urlMatch = /^https?:\/\/(?:www\.)?fab\.com\/listings\/([A-Za-z0-9_-]+)/i.exec(trimmed);
    const candidate = urlMatch?.[1] ?? trimmed;
    if (!LISTING_UID_PATTERN.test(candidate)) {
      return err({ kind: 'invalid_listing_uid', input: raw });
    }
    return ok(new ListingUid(candidate));
  }

  toString(): string {
    return this.#value;
  }

  toJSON(): string {
    return this.#value;
  }
}

export class FileUid {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static parse(raw: string): Result<FileUid, ValueError> {
    const trimmed = raw.trim();
    if (!LISTING_UID_PATTERN.test(trimmed)) {
      return err({ kind: 'invalid_file_uid', input: raw });
    }
    return ok(new FileUid(trimmed));
  }

  toString(): string {
    return this.#value;
  }

  toJSON(): string {
    return this.#value;
  }
}

export type SellerFilter =
  | { readonly kind: 'all' }
  | { readonly kind: 'seller'; readonly name: string };

export function parseSellerFilter(raw: string | undefined): Result<SellerFilter, ValueError> {
  if (raw === undefined || raw.trim() === '') {
    return ok({ kind: 'seller', name: DEFAULT_SELLER });
  }
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === 'all' || trimmed === '*') {
    return ok({ kind: 'all' });
  }
  if (trimmed.length > 120 || /[\r\n\0]/.test(trimmed)) {
    return err({ kind: 'invalid_seller', input: raw });
  }
  return ok({ kind: 'seller', name: trimmed });
}

export const LISTING_TYPES = [
  '3d-model',
  'material',
  'decal',
  'hdri',
  'audio',
  'vfx',
  'tool-and-plugin',
  'animation',
  'game-template',
  'all',
] as const;

export type ListingType = (typeof LISTING_TYPES)[number];

export interface ParsedListingType {
  readonly listingType: ListingType;
  readonly impliedCategory?: string;
}

export function parseListingTypeWithAlias(raw: string | undefined): Result<ParsedListingType, ValueError> {
  if (raw === undefined || raw.trim() === '') {
    return ok({ listingType: '3d-model' });
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'plant' || normalized === 'plants' || normalized === 'foliage') {
    return ok({ listingType: '3d-model', impliedCategory: 'nature-plants' });
  }
  if (normalized === 'animations') {
    return ok({ listingType: 'animation' });
  }
  if (normalized === 'textures' || normalized === 'surface' || normalized === 'surfaces') {
    return ok({ listingType: 'material' });
  }
  if ((LISTING_TYPES as readonly string[]).includes(normalized)) {
    return ok({ listingType: normalized as ListingType });
  }
  return err({ kind: 'invalid_listing_type', input: raw });
}

export function parseListingType(raw: string | undefined): Result<ListingType, ValueError> {
  const parsed = parseListingTypeWithAlias(raw);
  if (!parsed.ok) return parsed;
  return ok(parsed.value.listingType);
}

export const FORMAT_PREFERENCES = [
  'gltf',
  'fbx',
  'usd',
  'obj',
  'texture',
  'blender',
  'ue',
  'any',
] as const;
export type FormatPreference = (typeof FORMAT_PREFERENCES)[number];

export function parseFormatPreference(raw: string | undefined): Result<FormatPreference, ValueError> {
  if (raw === undefined || raw.trim() === '') {
    return ok('gltf');
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'glb' || normalized === 'gltf2') return ok('gltf');
  if (normalized === 'usdz') return ok('usd');
  if (normalized === 'blend') return ok('blender');
  if (normalized === 'textures' || normalized === 'texture-set' || normalized === 'pbr') return ok('texture');
  if (normalized === 'unreal' || normalized === 'unreal-engine' || normalized === 'uasset') return ok('ue');
  if ((FORMAT_PREFERENCES as readonly string[]).includes(normalized)) {
    return ok(normalized as FormatPreference);
  }
  return err({ kind: 'invalid_format', input: raw });
}

export const QUALITY_TIERS = ['low', 'medium', 'high', 'raw', 'any'] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];

export function parseQualityTier(raw: string | undefined): Result<QualityTier, ValueError> {
  if (raw === undefined || raw.trim() === '') {
    return ok('medium');
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'mid' || normalized === 'med') return ok('medium');
  if ((QUALITY_TIERS as readonly string[]).includes(normalized)) {
    return ok(normalized as QualityTier);
  }
  return err({ kind: 'invalid_quality_tier', input: raw });
}

export class SafeDirPath {
  readonly #resolved: string;

  private constructor(resolved: string) {
    this.#resolved = resolved;
  }

  static parse(raw: string): Result<SafeDirPath, ValueError> {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.includes('\0')) {
      return err({ kind: 'invalid_dir_path', input: raw });
    }
    return ok(new SafeDirPath(resolve(trimmed)));
  }

  toString(): string {
    return this.#resolved;
  }
}

export class SecretCsrfToken {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static parse(raw: string): Result<SecretCsrfToken, ValueError> {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || /[\r\n\0]/.test(trimmed)) {
      return err({ kind: 'invalid_csrf_token' });
    }
    return ok(new SecretCsrfToken(trimmed));
  }

  toHeaderValue(): string {
    return this.#value;
  }

  toString(): string {
    return '[REDACTED]';
  }

  toJSON(): string {
    return '[REDACTED]';
  }

  [INSPECT_CUSTOM](): string {
    return 'SecretCsrfToken([REDACTED])';
  }
}

export class SignedDownloadUrl {
  readonly #url: URL;

  private constructor(url: URL) {
    this.#url = url;
  }

  static parse(raw: string): Result<SignedDownloadUrl, ValueError> {
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'https:') {
        return err({ kind: 'invalid_download_url' });
      }
      return ok(new SignedDownloadUrl(parsed));
    } catch {
      return err({ kind: 'invalid_download_url' });
    }
  }

  host(): string {
    return this.#url.host;
  }

  pathname(): string {
    return this.#url.pathname;
  }

  toRequestUrl(): string {
    return this.#url.toString();
  }

  toString(): string {
    return `[REDACTED_URL host=${this.#url.host}]`;
  }

  toJSON(): string {
    return `[REDACTED_URL host=${this.#url.host}]`;
  }

  [INSPECT_CUSTOM](): string {
    return `SignedDownloadUrl([REDACTED_URL host=${this.#url.host}])`;
  }
}
