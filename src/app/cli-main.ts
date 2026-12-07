import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseConfig } from '../core/config-parser.js';
import { assertNever } from '../domain/result.js';
import { FabGateway } from '../infra/fab-gateway.js';
import { registerNativeMessagingHost } from '../infra/native-host-installer.js';
import { AssetService, formatAppError } from './asset-service.js';

const USAGE = `fab-megascans — Quixel Megascans & Fab.com asset fetcher

Commands:
  status                                  Check Fab.com browser login status
  register-extension [--native-host <js>] Register Chrome/Edge Native Messaging host so the extension
                                          can sync anytime with 1 click (no fab_login needed)
  login [options]                         Save Fab.com login session locally
    --extension                           Wait for 1 click in the bundled Chrome/Edge extension (default)
    --from-browser                        Sync ONLY fab.com cookies via chrome://inspect/#remote-debugging
    --cdp-url <url>                       Optional explicit CDP endpoint (e.g. http://127.0.0.1:9222)
    --browser-window                      Open a separate clean Chrome/Edge window to sign in manually
    --timeout <sec>                       Wait timeout in seconds
  import-session                          Import fab.com cookies from stdin (raw Cookie header or
                                          DevTools "Copy as cURL" snippet from any browser)
  search [query] [options]                Search Fab listings (default seller: Quixel Megascans)
    --seller <name|all>                   Seller filter (default: "Quixel Megascans")
    --type <3d-model|material|...|all>    Listing type (default: 3d-model)
    --category <slug>                     Category slug (repeatable, e.g. buildings-architecture)
    --tag <slug>                          Tag slug (repeatable)
    --include-paid                        Include paid listings in search results
    --limit <n>                           Max items (1-24, default 12)
    --cursor <cursor>                     Pagination cursor
    --thumbnails                          Cache preview thumbnails locally
  library [query] [options]               List or search assets owned in your Fab.com Library
    --limit <n>                           Max items (1-50, default 20)
    --cursor <cursor>                     Pagination cursor
    --thumbnails                          Cache preview thumbnails locally
  inspect <uid|url> [--no-thumbnail]      Inspect listing details and downloadable files
  download <uid|url> [options]            Download free/owned asset to cache (and optional folder)
    --file-uid <uid>                      Download an exact fileUid shown by inspect
    --format <gltf|fbx|usd|obj|texture|blender|ue|any>  Preferred format (default: gltf)
    --tier <low|medium|high|raw|any>      Preferred quality tier (default: medium)
    --strict-format                       Fail if preferred format is unavailable
    --out <dir>                           Copy downloaded asset into this directory
    --keep-archive                        Keep original ZIP archive alongside extracted files
    --force                               Re-download even if cached locally
  cache [query] [--format <fmt>]          List cached assets on disk
`;

function parseFlags(argv: readonly string[]): { positional: string[]; flags: Map<string, string[]> } {
  const positional: string[] = [];
  const flags = new Map<string, string[]>();

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        const list = flags.get(key) ?? [];
        list.push(next);
        flags.set(key, list);
        i++;
      } else {
        const list = flags.get(key) ?? [];
        list.push('true');
        flags.set(key, list);
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function flagOne(flags: Map<string, string[]>, key: string): string | undefined {
  return flags.get(key)?.[0];
}

function flagBool(flags: Map<string, string[]>, key: string): boolean {
  return flags.has(key);
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h' || command === 'help') {
    process.stdout.write(USAGE);
    return;
  }

  const parsedConfig = parseConfig(process.env, process.platform, homedir());
  if (!parsedConfig.ok) {
    const err = parsedConfig.error;
    switch (err.kind) {
      case 'invalid_data_dir':
      case 'invalid_browser_path':
      case 'invalid_boolean':
        process.stderr.write(`Config error: ${err.key}="${err.value}"\n`);
        break;
      case 'invalid_number':
        process.stderr.write(`Config error: ${err.key}="${err.value}" (${err.min}..${err.max})\n`);
        break;
      default:
        assertNever(err);
    }
    process.exitCode = 1;
    return;
  }

  const gateway = new FabGateway({ config: parsedConfig.value });
  const service = new AssetService({ config: parsedConfig.value, gateway });
  const { positional, flags } = parseFlags(rest);

  try {
    if (command === 'register-extension') {
      const explicitHost = flagOne(flags, 'native-host');
      const nativeHostPath =
        explicitHost ?? join(dirname(fileURLToPath(import.meta.url)), 'native-host.mjs');
      if (!existsSync(nativeHostPath)) {
        process.stderr.write(`Native host script not found: ${nativeHostPath}. Run npm run build first.\n`);
        process.exitCode = 1;
        return;
      }
      const res = registerNativeMessagingHost({
        dataDir: parsedConfig.value.dataDir.toString(),
        nativeHostScriptPath: nativeHostPath,
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'status') {
      const res = await service.authStatus();
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, auth: res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'login') {
      const timeoutSec = flagOne(flags, 'timeout');
      const timeoutMs = timeoutSec ? Number.parseInt(timeoutSec, 10) * 1000 : undefined;

      if (flagBool(flags, 'browser-window')) {
        process.stderr.write(
          'Opening a clean Chrome/Edge window to https://www.fab.com/ — sign into Epic Games, wait until fab.com shows your account, then close the browser window to finish...\n',
        );
        const res = await service.login(Number.isFinite(timeoutMs) ? timeoutMs : undefined);
        if (!res.ok) {
          process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
          process.exitCode = 1;
          return;
        }
        process.stdout.write(`${JSON.stringify({ ok: true, mode: 'browser_window', auth: res.value }, null, 2)}\n`);
        return;
      }

      if (flagBool(flags, 'from-browser') || flagOne(flags, 'cdp-url')) {
        process.stderr.write(
          'Connecting to your running Chrome/Edge remote debugging session (click "Allow" if prompted in the browser)...\n',
        );
        const res = await service.syncBrowserSession({
          cdpUrl: flagOne(flags, 'cdp-url'),
          timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : undefined,
        });
        if (!res.ok) {
          process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
          process.exitCode = 1;
          return;
        }
        process.stdout.write(`${JSON.stringify({ ok: true, mode: 'sync_browser', ...res.value }, null, 2)}\n`);
        return;
      }

      const res = await service.syncFromExtension({
        timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : 180_000,
        onListening: (port) => {
          process.stderr.write(
            `Listening on http://127.0.0.1:${port} — click the "Fab & Megascans MCP Connect" extension icon in Chrome/Edge and press "Sync Fab Session"...\n`,
          );
        },
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, mode: 'extension', ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'import-session') {
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const rawText = Buffer.concat(chunks).toString('utf8');
      const res = await service.importSession(rawText);
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, mode: 'import_session', ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'search') {
      const limitStr = flagOne(flags, 'limit');
      const res = await service.search({
        query: positional.join(' ') || undefined,
        seller: flagOne(flags, 'seller'),
        listingType: flagOne(flags, 'type'),
        categories: flags.get('category'),
        tags: flags.get('tag'),
        freeOnly: !flagBool(flags, 'include-paid'),
        limit: limitStr ? Number.parseInt(limitStr, 10) : undefined,
        cursor: flagOne(flags, 'cursor'),
        sortBy: flagOne(flags, 'sort'),
        fetchThumbnails: flagBool(flags, 'thumbnails'),
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'library') {
      const limitStr = flagOne(flags, 'limit');
      const res = await service.searchLibrary({
        query: positional.join(' ') || undefined,
        limit: limitStr ? Number.parseInt(limitStr, 10) : undefined,
        cursor: flagOne(flags, 'cursor'),
        sortBy: flagOne(flags, 'sort'),
        fetchThumbnails: flagBool(flags, 'thumbnails'),
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'inspect') {
      const uid = positional[0];
      if (!uid) {
        process.stderr.write('Usage: fab-megascans inspect <uid|url>\n');
        process.exitCode = 1;
        return;
      }
      const res = await service.inspect(uid, !flagBool(flags, 'no-thumbnail'));
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'download') {
      const uid = positional[0];
      if (!uid) {
        process.stderr.write('Usage: fab-megascans download <uid|url> [--format gltf] [--tier medium] [--out <dir>]\n');
        process.exitCode = 1;
        return;
      }
      const res = await service.download({
        uid,
        fileUid: flagOne(flags, 'file-uid'),
        format: flagOne(flags, 'format'),
        tier: flagOne(flags, 'tier'),
        strictFormat: flagBool(flags, 'strict-format'),
        outputDir: flagOne(flags, 'out'),
        keepArchive: flagBool(flags, 'keep-archive'),
        forceRedownload: flagBool(flags, 'force'),
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}\n`);
      return;
    }

    if (command === 'cache') {
      const res = service.listCache({
        query: positional.join(' ') || undefined,
        format: flagOne(flags, 'format'),
        seller: flagOne(flags, 'seller'),
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, count: res.value.length, items: res.value }, null, 2)}\n`);
      return;
    }

    process.stderr.write(`Unknown command "${command}".\n\n${USAGE}`);
    process.exitCode = 1;
  } finally {
    await service.close();
  }
}

await main();
