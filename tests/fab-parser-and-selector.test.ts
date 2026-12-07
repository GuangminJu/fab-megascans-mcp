import { describe, expect, it } from 'vitest';
import { evaluateEntitlement, selectAssetFile } from '../src/core/asset-selector.js';
import {
  detectHttpFailure,
  parseAssetFormatsPayload,
  parseDownloadInfo,
  parseListingDetail,
  parseSearchResponse,
} from '../src/core/fab-parser.js';
import { buildSearchPath } from '../src/core/fab-query.js';
import type { AssetDetail, AssetFileOption } from '../src/domain/fab-types.js';
import { ListingUid } from '../src/domain/values.js';

describe('Fab query builder & parser', () => {
  it('builds Quixel Megascans buildings search path matching Fab filters', () => {
    const path = buildSearchPath({
      query: 'concrete ruin',
      seller: { kind: 'seller', name: 'Quixel Megascans' },
      listingType: '3d-model',
      categories: ['buildings-architecture'],
      tags: [],
      freeOnly: true,
      limit: 10,
    });
    expect(path).toContain('/i/listings/search?');
    expect(path).toContain('seller=Quixel+Megascans');
    expect(path).toContain('listing_types=3d-model');
    expect(path).toContain('categories=buildings-architecture');
    expect(path).toContain('is_free=1');
    expect(path).toContain('q=concrete+ruin');
  });

  it('classifies Cloudflare challenges as verification_required without bypassing', () => {
    const cf = detectHttpFailure('/i/listings/search', {
      status: 403,
      contentType: 'text/html; charset=utf-8',
      bodyText: '<html><title>Just a moment...</title><div class="cf-turnstile"></div></html>',
    });
    expect(cf?.kind).toBe('verification_required');

    const unauth = detectHttpFailure('/i/users/me', {
      status: 401,
      contentType: 'application/json',
      bodyText: '{"detail":"Authentication credentials were not provided."}',
    });
    expect(unauth?.kind).toBe('auth_required');

    const rateLimited = detectHttpFailure('/i/listings/search', {
      status: 429,
      contentType: 'application/json',
      bodyText: '{}',
      retryAfterHeader: '12',
    });
    expect(rateLimited?.kind).toBe('rate_limited');
    if (rateLimited?.kind === 'rate_limited') {
      expect(rateLimited.retryAfterMs).toBe(12_000);
    }
  });

  it('parses search results, listing details, formats, and download-info payloads', () => {
    const search = parseSearchResponse({
      results: [
        {
          uid: '11111111-2222-3333-4444-555555555555',
          title: 'Damaged Concrete Pillar',
          listingType: '3d-model',
          user: { sellerName: 'Quixel Megascans' },
          category: { slug: 'buildings-architecture' },
          licenses: [{ offerId: 'offer-free-1', slug: 'standard', priceTier: { price: 0 } }],
          thumbnails: [
            {
              images: [
                { url: 'https://media.fab.com/thumb-320.jpg', width: 320 },
                { url: 'https://media.fab.com/thumb-720.jpg', width: 720 },
                { url: 'https://media.fab.com/thumb-1920.jpg', width: 1920 },
              ],
            },
          ],
        },
      ],
      cursors: { next: 'cursor-page-2' },
    });

    expect(search.ok).toBe(true);
    if (!search.ok) return;
    expect(search.value.items).toHaveLength(1);
    expect(search.value.items[0]?.title).toBe('Damaged Concrete Pillar');
    expect(search.value.items[0]?.isFree).toBe(true);
    expect(search.value.items[0]?.thumbnailUrl).toBe('https://media.fab.com/thumb-720.jpg');
    expect(search.value.nextCursor).toBe('cursor-page-2');

    const formats = parseAssetFormatsPayload([
      {
        assetFormatType: { code: 'gltf', name: 'glTF' },
        files: [
          { uid: 'f-low', name: 'pillar_low.zip', size: 10_000_000 },
          { uid: 'f-mid', name: 'pillar_medium.zip', size: 25_000_000 },
          { uid: 'f-high', name: 'pillar_high.zip', size: 80_000_000 },
        ],
      },
      {
        assetFormatType: { code: 'fbx', name: 'FBX' },
        files: [{ uid: 'f-fbx', name: 'pillar_medium_fbx.zip', size: 30_000_000 }],
      },
    ]);
    expect(formats.ok).toBe(true);
    if (!formats.ok) return;
    expect(formats.value).toHaveLength(4);

    const detail = parseListingDetail(
      {
        uid: '11111111-2222-3333-4444-555555555555',
        title: 'Damaged Concrete Pillar',
        description: '<p>Scanned concrete pillar</p>',
        user: { sellerName: 'Quixel Megascans' },
        licenses: [{ offerId: 'offer-free-1', slug: 'standard', priceTier: { price: 0 } }],
      },
      [
        {
          assetFormatType: { code: 'gltf', name: 'glTF' },
          files: [{ uid: 'f-mid', name: 'pillar_medium.zip', size: 25_000_000 }],
        },
      ],
      { acquired: false },
    );
    expect(detail.ok).toBe(true);
    if (!detail.ok) return;
    expect(detail.value.description).toBe('Scanned concrete pillar');
    expect(detail.value.files).toHaveLength(1);

    const dl = parseDownloadInfo(
      { downloadInfo: [{ downloadUrl: 'https://distro.epicgames.com/pkg.zip?cf_token=abc' }] },
      '/download-info',
    );
    expect(dl.ok).toBe(true);
  });
});

describe('Entitlement safety & format selection', () => {
  const uid = ListingUid.parse('11111111-2222-3333-4444-555555555555');
  if (!uid.ok) throw new Error('test uid failed');

  const baseDetail: AssetDetail = {
    uid: uid.value,
    title: 'Concrete Wall',
    description: '',
    seller: 'Quixel Megascans',
    listingType: '3d-model',
    categories: ['buildings-architecture'],
    tags: [],
    isOwned: false,
    isFree: false,
    lowestPriceUsd: 19.99,
    licenses: [{ offerId: 'offer-paid', slug: 'standard', label: 'Standard', priceUsd: 19.99, isFree: false }],
    files: [],
    listingUrl: 'https://www.fab.com/listings/11111111-2222-3333-4444-555555555555',
  };

  it('blocks unowned paid assets and allows owned or free assets', () => {
    expect(evaluateEntitlement(baseDetail)).toEqual({ kind: 'blocked_paid', priceUsd: 19.99 });
    expect(evaluateEntitlement({ ...baseDetail, isOwned: true })).toEqual({ kind: 'already_owned' });
    expect(
      evaluateEntitlement({
        ...baseDetail,
        isFree: true,
        lowestPriceUsd: 0,
        licenses: [{ offerId: 'free-offer-42', slug: 'standard', label: 'Standard', priceUsd: 0, isFree: true }],
      }),
    ).toEqual({ kind: 'claim_free', offerId: 'free-offer-42' });
  });

  it('picks preferred format and tier, and respects strictFormat', () => {
    const files: AssetFileOption[] = [
      { fileUid: '1', fileName: 'wall_low.zip', sizeBytes: 500, formatCode: 'gltf', formatLabel: 'glTF', normalizedFormat: 'gltf', tier: 'low' },
      { fileUid: '2', fileName: 'wall_medium.zip', sizeBytes: 1500, formatCode: 'gltf', formatLabel: 'glTF', normalizedFormat: 'gltf', tier: 'medium' },
      { fileUid: '3', fileName: 'wall_high.zip', sizeBytes: 4500, formatCode: 'fbx', formatLabel: 'FBX', normalizedFormat: 'fbx', tier: 'high' },
    ];

    const picked = selectAssetFile(uid.value.toString(), files, 'gltf', 'medium', false);
    expect(picked.ok).toBe(true);
    if (picked.ok) expect(picked.value.fileUid).toBe('2');

    const strictMissing = selectAssetFile(uid.value.toString(), files, 'usd', 'medium', true);
    expect(strictMissing.ok).toBe(false);
    if (!strictMissing.ok) expect(strictMissing.error.kind).toBe('format_unavailable');
  });

  it('handles real Fab search pricing where isFree is false but startingPrice.price is 0', () => {
    const search = parseSearchResponse({
      results: [
        {
          uid: 'ea48c027-9dc7-4ce5-80d0-8f148f7678fa',
          title: 'Cement Rubble',
          isFree: false,
          startingPrice: {
            offerId: 'e61dc5040b8c421fa8cac8e2713844b1',
            priceTierId: 'tier_USD_0',
            price: 0,
          },
          licenses: [
            { name: 'UEFN - Reference only', priceTier: 'tier_USD_0', uid: 'tmpl-1' },
            { name: 'Personal', priceTier: 'tier_USD_0', uid: 'tmpl-2' },
          ],
          user: { sellerName: 'Quixel Megascans' },
        },
      ],
    });
    expect(search.ok).toBe(true);
    if (!search.ok) return;
    expect(search.value.items[0]?.isFree).toBe(true);
    expect(search.value.items[0]?.priceUsd).toBe(0);
  });

  it('prefers personal over uefn-reference-only when claiming free licenses and ignores virtual UEFN files', () => {
    const decision = evaluateEntitlement({
      ...baseDetail,
      isFree: true,
      lowestPriceUsd: 0,
      licenses: [
        { offerId: 'offer-uefn', slug: 'uefn-reference-only', label: 'UEFN - Reference only', priceUsd: 0, isFree: true },
        { offerId: 'offer-personal', slug: 'personal', label: 'Personal', priceUsd: 0, isFree: true },
        { offerId: 'offer-pro', slug: 'professional', label: 'Professional', priceUsd: 0, isFree: true },
      ],
    });
    expect(decision).toEqual({ kind: 'claim_free', offerId: 'offer-personal' });

    const picked = selectAssetFile(
      uid.value.toString(),
      [
        { fileUid: 'u1', fileName: '/Quixel@fab.com/Cement_Rubble', formatCode: 'uefn', formatLabel: 'UEFN Reference', normalizedFormat: 'any', tier: 'any' },
      ],
      'any',
      'any',
      false,
    );
    expect(picked.ok).toBe(false);
    if (!picked.ok) expect(picked.error.kind).toBe('format_unavailable');
  });
});
