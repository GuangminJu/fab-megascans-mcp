import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { parseConfig } from '../src/core/config-parser.js';
import {
  ListingUid,
  parseFormatPreference,
  parseQualityTier,
  parseSellerFilter,
  SecretCsrfToken,
  SignedDownloadUrl,
} from '../src/domain/values.js';

describe('Boundary value types', () => {
  it('parses a raw UID and extracts UID from a full Fab listing URL', () => {
    const raw = ListingUid.parse('abc12345-6789-4abc-9def-0123456789ab');
    expect(raw.ok).toBe(true);
    if (raw.ok) expect(raw.value.toString()).toBe('abc12345-6789-4abc-9def-0123456789ab');

    const fromUrl = ListingUid.parse('https://www.fab.com/listings/abc12345-6789-4abc-9def-0123456789ab?ref=search');
    expect(fromUrl.ok).toBe(true);
    if (fromUrl.ok) expect(fromUrl.value.toString()).toBe('abc12345-6789-4abc-9def-0123456789ab');
  });

  it('rejects malformed or path-traversal listing UIDs', () => {
    expect(ListingUid.parse('').ok).toBe(false);
    expect(ListingUid.parse('../secret').ok).toBe(false);
    expect(ListingUid.parse('a/b').ok).toBe(false);
  });

  it('never leaks SecretCsrfToken through stringification, JSON, or util.inspect', () => {
    const parsed = SecretCsrfToken.parse('super-secret-csrf-token-value');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(String(parsed.value)).toBe('[REDACTED]');
    expect(JSON.stringify({ csrf: parsed.value })).not.toContain('super-secret-csrf-token-value');
    expect(inspect(parsed.value)).not.toContain('super-secret-csrf-token-value');
    expect(parsed.value.toHeaderValue()).toBe('super-secret-csrf-token-value');
  });

  it('redacts SignedDownloadUrl tokens and enforces HTTPS', () => {
    expect(SignedDownloadUrl.parse('http://cdn.example.com/file.zip').ok).toBe(false);
    expect(SignedDownloadUrl.parse('file:///etc/passwd').ok).toBe(false);

    const parsed = SignedDownloadUrl.parse('https://cdn.epicgames.com/asset.zip?cf_token=TOPSECRET&expires=9999');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.value.host()).toBe('cdn.epicgames.com');
    expect(String(parsed.value)).not.toContain('TOPSECRET');
    expect(JSON.stringify(parsed.value)).not.toContain('TOPSECRET');
    expect(inspect(parsed.value)).not.toContain('TOPSECRET');
    expect(parsed.value.toRequestUrl()).toContain('cf_token=TOPSECRET');
  });

  it('normalizes seller, format, and quality aliases cleanly', () => {
    const defaultSeller = parseSellerFilter(undefined);
    expect(defaultSeller).toEqual({ ok: true, value: { kind: 'seller', name: 'Quixel Megascans' } });
    expect(parseSellerFilter('all')).toEqual({ ok: true, value: { kind: 'all' } });

    expect(parseFormatPreference('glb')).toEqual({ ok: true, value: 'gltf' });
    expect(parseFormatPreference('unreal-engine')).toEqual({ ok: true, value: 'ue' });
    expect(parseQualityTier('mid')).toEqual({ ok: true, value: 'medium' });
  });
});

describe('Config boundary parsing', () => {
  it('resolves platform defaults and rejects invalid numeric or boolean env vars', () => {
    const win = parseConfig({ LOCALAPPDATA: 'C:\\Users\\Demo\\AppData\\Local' }, 'win32', 'C:\\Users\\Demo');
    expect(win.ok).toBe(true);
    if (win.ok) {
      expect(win.value.headlessSession).toBe(true);
      expect(win.value.requestIntervalMs).toBe(600);
      expect(win.value.profileDir.toString()).toContain('browser-profile');
    }

    const badNum = parseConfig({ FAB_REQUEST_INTERVAL_MS: 'abc' }, 'linux', '/home/demo');
    expect(badNum.ok).toBe(false);
    if (!badNum.ok) expect(badNum.error.kind).toBe('invalid_number');

    const badBool = parseConfig({ FAB_HEADLESS: 'maybe' }, 'linux', '/home/demo');
    expect(badBool.ok).toBe(false);
    if (!badBool.ok) expect(badBool.error.kind).toBe('invalid_boolean');
  });
});
