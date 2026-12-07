import { describe, expect, it } from 'vitest';
import { parseExtensionSyncPayload } from '../src/core/cookie-parser.js';
import { ok } from '../src/domain/result.js';
import { isAllowedExtensionOrigin, waitForExtensionPairing } from '../src/infra/pairing-server.js';

describe('Companion extension pairing server', () => {
  it('validates allowed extension origins strictly', () => {
    expect(isAllowedExtensionOrigin('chrome-extension://abcdefghijklmnop')).toBe(true);
    expect(isAllowedExtensionOrigin('moz-extension://1234-5678')).toBe(true);
    expect(isAllowedExtensionOrigin('https://evil.example')).toBe(false);
    expect(isAllowedExtensionOrigin('http://localhost:3000')).toBe(false);
    expect(isAllowedExtensionOrigin(undefined)).toBe(false);
  });

  it('parses Chrome cookies payload and drops non-fab.com domains', () => {
    const parsed = parseExtensionSyncPayload({
      cookies: [
        { name: 'SID', value: 'other-site', domain: '.google.com', path: '/', secure: true, httpOnly: true },
        {
          name: 'fab_sessionid',
          value: 'fab-sess-value',
          domain: '.fab.com',
          path: '/',
          secure: true,
          httpOnly: true,
          sameSite: 'lax',
          expirationDate: Math.floor(Date.now() / 1000) + 3600,
        },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.count()).toBe(1);
    expect(parsed.value.cookieNames()).toEqual(['fab_sessionid']);
  });

  it('rejects non-extension cross-origin POSTs and accepts valid extension sync on 127.0.0.1', async () => {
    let listeningPort = 0;
    const pairingPromise = waitForExtensionPairing({
      timeoutMs: 10_000,
      ports: [48911, 48912],
      onListening: (port) => {
        listeningPort = port;
      },
      onCookiesReceived: async (jar) => {
        expect(jar.hasSessionCookie()).toBe(true);
        return ok({ status: 'authenticated', accountName: 'MellosTest' });
      },
    });

    // Wait briefly until server binds.
    while (listeningPort === 0) {
      await new Promise((r) => setTimeout(r, 15));
    }

    const health = await fetch(`http://127.0.0.1:${listeningPort}/health`);
    expect(health.status).toBe(200);

    // Non-extension origin must be rejected with 403.
    const evilResp = await fetch(`http://127.0.0.1:${listeningPort}/sync-fab-session`, {
      method: 'POST',
      headers: {
        Origin: 'https://evil.example',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cookies: [] }),
    });
    expect(evilResp.status).toBe(403);

    // Valid chrome-extension origin succeeds and resolves pairing.
    const okResp = await fetch(`http://127.0.0.1:${listeningPort}/sync-fab-session`, {
      method: 'POST',
      headers: {
        Origin: 'chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        cookies: [
          { name: 'fab_sessionid', value: 'sess-ok', domain: '.fab.com', path: '/', secure: true, httpOnly: true },
          { name: 'fab_csrftoken', value: 'csrf-ok', domain: '.fab.com', path: '/', secure: true, httpOnly: false },
        ],
      }),
    });
    expect(okResp.status).toBe(200);
    const okJson = (await okResp.json()) as { ok: boolean; accountName?: string };
    expect(okJson.ok).toBe(true);
    expect(okJson.accountName).toBe('MellosTest');

    const result = await pairingPromise;
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.syncedCookieCount).toBe(2);
      expect(result.value.auth.status).toBe('authenticated');
    }
  });
});
