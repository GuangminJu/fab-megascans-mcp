import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  isFabDomain,
  parseDevToolsActivePort,
  parseImportedCookieText,
  SecretFabCookieJar,
} from '../src/core/cookie-parser.js';

describe('DevToolsActivePort & Fab cookie boundary parsing', () => {
  it('parses valid DevToolsActivePort contents and rejects malformed files', () => {
    const parsed = parseDevToolsActivePort('52341\n/devtools/browser/1ed17c43-53f8-4ecf-beb8-f3f33e7d5af2\n');
    expect(parsed).toEqual({
      ok: true,
      value: 'ws://127.0.0.1:52341/devtools/browser/1ed17c43-53f8-4ecf-beb8-f3f33e7d5af2',
    });

    expect(parseDevToolsActivePort('').ok).toBe(false);
    expect(parseDevToolsActivePort('99999\n/devtools/browser/x').ok).toBe(false);
    expect(parseDevToolsActivePort('9222\n/bad-path').ok).toBe(false);
  });

  it('keeps ONLY fab.com cookies and redacts all secret values from logs and JSON', () => {
    expect(isFabDomain('fab.com')).toBe(true);
    expect(isFabDomain('.fab.com')).toBe(true);
    expect(isFabDomain('www.fab.com')).toBe(true);
    expect(isFabDomain('evilfab.com')).toBe(false);
    expect(isFabDomain('google.com')).toBe(false);

    const jar = SecretFabCookieJar.fromRawCookies([
      { name: 'SID', value: 'gmail-secret', domain: '.google.com', path: '/', secure: true, httpOnly: true },
      { name: 'fab_sessionid', value: 'super-secret-session', domain: '.fab.com', path: '/', secure: true, httpOnly: true },
      { name: 'fab_csrftoken', value: 'super-secret-csrf', domain: 'www.fab.com', path: '/', secure: true, httpOnly: false },
    ]);

    expect(jar.ok).toBe(true);
    if (!jar.ok) return;
    expect(jar.value.count()).toBe(2);
    expect(jar.value.cookieNames()).toEqual(['fab_sessionid', 'fab_csrftoken']);
    expect(jar.value.hasSessionCookie()).toBe(true);

    expect(String(jar.value)).not.toContain('super-secret');
    expect(JSON.stringify(jar.value)).not.toContain('super-secret');
    expect(inspect(jar.value)).not.toContain('super-secret');
  });

  it('parses fab.com cookies from both Copy-as-cURL and raw Cookie headers', () => {
    const curl = `curl 'https://www.fab.com/i/users/me' -H 'accept: application/json' -H 'cookie: other=1; fab_sessionid=sess123; fab_csrftoken=csrf456'`;
    const fromCurl = parseImportedCookieText(curl);
    expect(fromCurl.ok).toBe(true);
    if (fromCurl.ok) {
      expect(fromCurl.value.cookieNames()).toEqual(['fab_sessionid', 'fab_csrftoken']);
    }

    const fromHeader = parseImportedCookieText('fab_sessionid=abc; fab_csrftoken=xyz; unrelated=999');
    expect(fromHeader.ok).toBe(true);
    if (fromHeader.ok) {
      expect(fromHeader.value.cookieNames()).toEqual(['fab_sessionid', 'fab_csrftoken']);
    }
  });
});
