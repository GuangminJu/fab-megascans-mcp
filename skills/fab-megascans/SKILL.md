---
name: fab-megascans
description: >-
  Search, visually inspect thumbnails, and download free or already-owned Quixel
  Megascans and Fab.com 3D assets (glTF, FBX, USD, OBJ, PBR textures) into a
  shared local cache or target project folder using the user's own browser login.
---

# Fab & Quixel Megascans Asset Workflow

Use the `fab-megascans-mcp` tools whenever the user or current project needs 3D models, architectural props, vegetation, surfaces/materials, or decals from Quixel Megascans or Fab.com.

## Standard Workflow

1. **Check local cache first (`fab_cache_list`)**
   - Always check if a suitable model is already cached locally so you avoid redundant downloads.
2. **Verify login when needed (`fab_auth_status` / `fab_login`)**
   - If a call returns `AUTH_REQUIRED` or `VERIFICATION_REQUIRED`, simply ask the user to click the **"Fab & Megascans MCP Connect"** Chrome/Edge extension icon → **"Sync Fab Session"** (with Chrome Native Messaging auto-registered, the extension syncs directly without needing `fab_login` first!).
   - If the user has not registered the native host yet or prefers pairing, call `fab_login` (`mode: "extension"`).
   - Never try to bypass authentication or Cloudflare checks.
3. **Search (`fab_search` or `fab_library`)**
   - Use `fab_library` when looking for assets the user already owns or purchased on Fab.com.
   - Use `fab_search` for the catalog: defaults to seller `Quixel Megascans`, `listingType: "3d-model"`, and `freeOnly: true`. Supports `3d-model`, `material`, `decal`, `hdri`, `audio`, `vfx`, `tool-and-plugin`, `animation`, `game-template`, `plant` (auto-mapped to `3d-model` + `nature-plants`), or `all`.
   - Pass `seller: "all"` when the user wants broader Fab.com results beyond Quixel Megascans.
   - Pass `fetchThumbnails: true` when comparing multiple visual candidates.
4. **Inspect before downloading (`fab_inspect`)**
   - Inspect candidate UIDs to verify entitlement (`free` / `already_owned` / `paid`), available files (`fileUid`, `sizeMB`, `formatCode`, `tier`, and `downloadKind`: `direct_file` vs `ue_manifest`).
   - When `localThumbnailPath` is returned and you have image-reading capability, inspect the thumbnail to verify style and quality before downloading large archives.
5. **Download (`fab_download`)**
   - Prefer `format: "gltf"`, `"fbx"`, or `"texture"` (for materials) and `tier: "medium"` unless the user specifies otherwise.
   - Pass `fileUid` from `fab_inspect` whenever you need an exact file (for example, a separate `textures.zip`, `.blend`, or specific tier archive).
   - Skip `ue_manifest` entries (chunked Epic Launcher manifests) unless the user specifically wants Epic Launcher guidance.
   - Pass `outputDir` to place a ready-to-use copy into the current project while keeping the canonical asset in the shared local cache.
   - Read the returned `record.extractedFiles` and `asset-manifest.json` to wire meshes and PBR textures accurately.

## Safety Guardrails

- Paid assets are strictly blocked (`PAID_ASSET_BLOCKED`). Never attempt to purchase paid listings automatically; ask the user to acquire paid items directly on fab.com first.
- Keep search and inspection calls moderate and targeted rather than bulk-scraping the catalog.
