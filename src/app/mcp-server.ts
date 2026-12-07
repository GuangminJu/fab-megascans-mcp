import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  DEFAULT_SELLER,
  FORMAT_PREFERENCES,
  LISTING_TYPES,
  QUALITY_TIERS,
} from '../domain/values.js';
import { formatAppError, type AppError, type AssetService } from './asset-service.js';

function jsonContent(payload: unknown, isError = false) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

function errorContent(error: AppError) {
  return jsonContent({ ok: false, error: formatAppError(error) }, true);
}

export function createFabMcpServer(service: AssetService, version = '0.1.0'): McpServer {
  const server = new McpServer({
    name: 'fab-megascans-mcp',
    version,
  });

  server.tool(
    'fab_auth_status',
    'Check whether the user has an active authenticated Fab.com browser session.',
    {},
    async () => {
      const result = await service.authStatus();
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, auth: result.value });
    },
  );

  server.tool(
    'fab_login',
    'Authenticate with Fab.com. Recommended default mode="extension" starts a local 127.0.0.1 receiver and waits for 1 click in the bundled "Fab & Megascans MCP Connect" Chrome/Edge extension to sync ONLY fab.com cookies from your already logged-in browser. Also supports mode="sync_browser" (chrome://inspect/#remote-debugging) and mode="browser_window".',
    {
      mode: z
        .enum(['extension', 'sync_browser', 'browser_window'])
        .optional()
        .describe('Authentication mode: "extension" (default, 1-click companion Chrome/Edge extension), "sync_browser" (chrome://inspect/#remote-debugging), or "browser_window" (standalone clean browser).'),
      cdpUrl: z
        .string()
        .optional()
        .describe('Optional explicit CDP endpoint (e.g. http://127.0.0.1:9222) when mode="sync_browser".'),
      timeoutSeconds: z
        .number()
        .int()
        .min(15)
        .max(900)
        .optional()
        .describe('Maximum seconds to wait for completion (default 180 for extension, 60 for sync_browser, 300 for browser_window).'),
    },
    async ({ mode, cdpUrl, timeoutSeconds }) => {
      const selected = mode ?? 'extension';
      if (selected === 'extension') {
        const result = await service.syncFromExtension({
          timeoutMs: timeoutSeconds ? timeoutSeconds * 1000 : 180_000,
        });
        if (!result.ok) return errorContent(result.error);
        return jsonContent({ ok: true, mode: 'extension', ...result.value });
      }

      if (selected === 'sync_browser') {
        const result = await service.syncBrowserSession({
          cdpUrl,
          timeoutMs: timeoutSeconds ? timeoutSeconds * 1000 : undefined,
        });
        if (!result.ok) return errorContent(result.error);
        return jsonContent({ ok: true, mode: 'sync_browser', ...result.value });
      }

      const result = await service.login(timeoutSeconds ? timeoutSeconds * 1000 : undefined);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, mode: 'browser_window', auth: result.value });
    },
  );

  server.tool(
    'fab_search',
    `Search 3D models, materials, decals, and plants on Fab.com (defaults to seller "${DEFAULT_SELLER}" and free listings).`,
    {
      query: z.string().optional().describe('Search keywords, e.g. "concrete ruin" or "brick wall".'),
      seller: z
        .string()
        .optional()
        .describe(`Seller filter (default "${DEFAULT_SELLER}"). Pass "all" to search all Fab sellers.`),
      listingType: z
        .enum([...LISTING_TYPES, 'plant'])
        .optional()
        .describe('Asset type filter (default "3d-model"). Supports 3d-model, material, decal, hdri, audio, vfx, tool-and-plugin, animation, game-template, plant (auto-mapped to 3d-model + nature-plants), or all.'),
      categories: z
        .array(z.string())
        .optional()
        .describe('Optional Fab category slugs, e.g. ["buildings-architecture"].'),
      tags: z.array(z.string()).optional().describe('Optional Fab tag slugs.'),
      freeOnly: z.boolean().optional().describe('Only show free assets (default true).'),
      limit: z.number().int().min(1).max(24).optional().describe('Max results to return (default 12).'),
      cursor: z.string().optional().describe('Pagination cursor returned from a previous search.'),
      sortBy: z.string().optional().describe('Optional Fab sort expression, e.g. "-publishedAt".'),
      fetchThumbnails: z
        .boolean()
        .optional()
        .describe('If true, download preview thumbnails locally so you can inspect them visually.'),
    },
    async (args) => {
      const result = await service.search(args);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, ...result.value });
    },
  );

  server.tool(
    'fab_library',
    'List and search assets already owned in the signed-in user\'s Fab.com Library (including purchased paid assets and previously claimed free assets).',
    {
      query: z.string().optional().describe('Optional keyword search inside your owned Fab library.'),
      limit: z.number().int().min(1).max(50).optional().describe('Max items to return (default 20).'),
      cursor: z.string().optional().describe('Pagination cursor returned from a previous fab_library call.'),
      sortBy: z.string().optional().describe('Optional sort order (default "-createdAt").'),
      fetchThumbnails: z
        .boolean()
        .optional()
        .describe('Download preview thumbnails locally for visual inspection (default false).'),
    },
    async (args) => {
      const result = await service.searchLibrary(args);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, ...result.value });
    },
  );

  server.tool(
    'fab_inspect',
    'Inspect a specific Fab.com listing by UID or URL: shows description, entitlement (free/already_owned/paid), available files (with fileUid, sizeMB, format, tier, and downloadKind), and saves a local preview thumbnail.',
    {
      uid: z.string().describe('Fab listing UID or full https://www.fab.com/listings/<uid> URL.'),
      fetchThumbnail: z
        .boolean()
        .optional()
        .describe('Download the preview thumbnail locally for visual inspection (default true).'),
    },
    async ({ uid, fetchThumbnail }) => {
      const result = await service.inspect(uid, fetchThumbnail ?? true);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, ...result.value });
    },
  );

  server.tool(
    'fab_download',
    'Download a free or already-owned Fab.com / Quixel Megascans asset into the local shared cache (extracting ZIPs and writing asset-manifest.json), and optionally copy it into a project output directory. Supports exact fileUid selection from fab_inspect (e.g. separate textures.zip or .blend files). Never buys paid assets.',
    {
      uid: z.string().describe('Fab listing UID or full https://www.fab.com/listings/<uid> URL.'),
      fileUid: z
        .string()
        .optional()
        .describe('Optional exact fileUid from fab_inspect to download a specific file (such as textures.zip, .blend, or a specific tier). Overrides format/tier matching.'),
      format: z
        .enum(FORMAT_PREFERENCES)
        .optional()
        .describe('Preferred format: gltf (default), fbx, usd, obj, texture, blender, ue, or any.'),
      tier: z
        .enum(QUALITY_TIERS)
        .optional()
        .describe('Preferred texture/mesh quality tier: low, medium (default), high, raw, or any.'),
      strictFormat: z
        .boolean()
        .optional()
        .describe('If true, fail instead of falling back when the exact preferred format is unavailable.'),
      outputDir: z
        .string()
        .optional()
        .describe('Optional target project folder where a ready-to-use copy of the asset will be placed.'),
      keepArchive: z
        .boolean()
        .optional()
        .describe('Keep the original ZIP archive alongside extracted files (default false for ZIPs).'),
      forceRedownload: z
        .boolean()
        .optional()
        .describe('Bypass the local cache and re-download from Fab (default false).'),
    },
    async (args) => {
      const result = await service.download(args);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, ...result.value });
    },
  );

  server.tool(
    'fab_cache_list',
    'Search and list previously downloaded assets in the local shared cache for instant offline reuse across projects.',
    {
      query: z.string().optional().describe('Keyword filter across cached titles, UIDs, and file names.'),
      uid: z.string().optional().describe('Exact listing UID filter.'),
      format: z.enum(FORMAT_PREFERENCES).optional().describe('Filter by normalized format.'),
      seller: z.string().optional().describe('Filter by seller name.'),
    },
    async (args) => {
      const result = service.listCache(args);
      if (!result.ok) return errorContent(result.error);
      return jsonContent({ ok: true, count: result.value.length, items: result.value });
    },
  );

  return server;
}
