import { describe, expect, it } from 'vitest';
import {
  buildNativeHostManifest,
  decodeNativeMessage,
  encodeNativeMessage,
  EXTENSION_ORIGIN,
  NATIVE_HOST_NAME,
  parseNativeRequest,
} from '../src/core/native-messaging.js';

describe('Chrome Native Messaging wire protocol', () => {
  it('encodes and decodes 4-byte little-endian framed JSON messages cleanly', () => {
    const encoded = encodeNativeMessage({ type: 'ping' });
    expect(encoded.readUInt32LE(0)).toBe(encoded.length - 4);

    // Partial buffer returns incomplete without failing.
    expect(decodeNativeMessage(encoded.subarray(0, 3))).toEqual({ ok: false, error: 'incomplete' });
    expect(decodeNativeMessage(encoded.subarray(0, encoded.length - 1))).toEqual({ ok: false, error: 'incomplete' });

    const decoded = decodeNativeMessage(encoded);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.value.message).toEqual({ type: 'ping' });
    expect(decoded.value.bytesConsumed).toBe(encoded.length);
  });

  it('rejects zero-length or oversized native frames', () => {
    const zero = Buffer.alloc(4);
    zero.writeUInt32LE(0, 0);
    const r1 = decodeNativeMessage(zero);
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.error).not.toBe('incomplete');

    const huge = Buffer.alloc(4);
    huge.writeUInt32LE(5_000_000, 0);
    const r2 = decodeNativeMessage(huge);
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error).not.toBe('incomplete');
  });

  it('parses ping and sync requests and keeps only fab.com cookies', () => {
    expect(parseNativeRequest({ type: 'ping' })).toEqual({ ok: true, value: { type: 'ping' } });

    const syncReq = parseNativeRequest({
      type: 'sync',
      cookies: [
        { name: 'SID', value: 'x', domain: '.google.com', path: '/', secure: true, httpOnly: true },
        { name: 'fab_sessionid', value: 'abc', domain: '.fab.com', path: '/', secure: true, httpOnly: true },
      ],
    });
    expect(syncReq.ok).toBe(true);
    if (syncReq.ok && syncReq.value.type === 'sync') {
      expect(syncReq.value.cookies.cookieNames()).toEqual(['fab_sessionid']);
    }

    expect(parseNativeRequest({ type: 'unknown' }).ok).toBe(false);
  });

  it('builds a valid Native Messaging host manifest locked to the deterministic extension origin', () => {
    const manifest = buildNativeHostManifest('C:\\host\\fab-megascans-native-host.cmd');
    expect(manifest.name).toBe(NATIVE_HOST_NAME);
    expect(manifest.type).toBe('stdio');
    expect(manifest.allowed_origins).toEqual([EXTENSION_ORIGIN]);
  });
});
