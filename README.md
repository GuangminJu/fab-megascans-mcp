# fab-megascans-mcp

[![license](https://img.shields.io/badge/license-MIT-444)](LICENSE)

English | [简体中文](README.zh-CN.md)

A cross-platform **MCP plugin + CLI** for **Claude Code**, **OpenAI Codex / ChatGPT**, and **Antigravity (AGY)** that lets AI agents search, visually inspect thumbnails, and download **free or already-owned** Quixel Megascans and Fab.com 3D assets (glTF, FBX, USD, OBJ, PBR textures) using your own Chrome/Edge login session.

Sign in **once** in a real browser window — afterward, any AI session across any project can fetch 3D models on demand into a shared local cache.

## Key Features

- **One repo, three native plugin hosts**: ships with manifests and shared `SKILL.md` for **Claude Code** (`.claude-plugin/`), **OpenAI Codex / ChatGPT** (`.codex-plugin/` + `.agents/plugins/`), and **Antigravity** (`plugin.json` + `mcp_config.json`), plus standard MCP stdio compatibility for Claude Desktop / Cursor / Windsurf.
- **Zero `node_modules` at install time**: prebuilt single-file bundles (`dist/server.mjs`, `dist/cli.mjs`) — requires only **Node.js 18+** and an installed **Chrome / Edge / Brave / Chromium** (no 300 MB Playwright Chromium download).
- **One-time interactive browser login**: launches your local Chrome/Edge with an isolated profile directory (`~/.local/share/fab-megascans-mcp/browser-profile` or `%LOCALAPPDATA%\fab-megascans-mcp\browser-profile`). Your credentials never touch this code.
- **Shared transactional asset cache**: downloaded ZIPs are streamed to `.part` files, verified with SHA-256, extracted safely with Zip-Slip protection, and atomically committed with an `asset-manifest.json` and searchable `index.json` for instant offline reuse across projects.
- **Visual selection for multimodal AI**: `fab_search` and `fab_inspect` can save preview thumbnails locally so Claude / GPT / AGY can visually inspect a model before downloading large archives.
- **Strict safety & compliance boundaries**:
  - **Never bypasses** Cloudflare, CAPTCHAs, or login walls — if Fab requests human verification, the tool stops immediately and returns `VERIFICATION_REQUIRED` so you can verify interactively.
  - **Never purchases paid assets** — automatically refuses any non-free, unowned asset (`PAID_ASSET_BLOCKED`).
  - **Never logs secrets** — CSRF tokens and signed CDN URLs are redacted in all string/JSON representations.

## Prerequisites

- **Node.js 18+**
- **Google Chrome**, **Microsoft Edge**, **Brave**, or **Chromium** installed locally (or set `FAB_BROWSER_PATH`)
- An **Epic Games / Fab.com** account

## Installation

### 1. Claude Code

```bash
claude plugin marketplace add GuangminJu/fab-megascans-mcp
claude plugin install fab-megascans-mcp@fab-megascans-mcp
```

Or inside Claude Code chat:

```text
/plugin marketplace add GuangminJu/fab-megascans-mcp
/plugin install fab-megascans-mcp@fab-megascans-mcp
```

### 2. OpenAI Codex / ChatGPT Codex

```bash
codex plugin marketplace add https://github.com/GuangminJu/fab-megascans-mcp
codex plugin add fab-megascans-mcp@fab-megascans-mcp
```

Or clone and run the bundled installer:

```bash
git clone https://github.com/GuangminJu/fab-megascans-mcp.git
cd fab-megascans-mcp
node install.mjs codex
```

### 3. Antigravity (AGY)

```bash
agy plugin install https://github.com/GuangminJu/fab-megascans-mcp
```

Or clone and run:

```bash
git clone https://github.com/GuangminJu/fab-megascans-mcp.git
cd fab-megascans-mcp
node install.mjs agy
```

### 4. Generic MCP Clients (Claude Desktop, Cursor, Windsurf)

Clone the repository and add this to your MCP config:

```json
{
  "mcpServers": {
    "fab-megascans-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/fab-megascans-mcp/dist/server.mjs"]
    }
  }
}
```

### One-Time Login (1-Click Direct Extension Sync — No `fab_login` Needed)

No need to re-enter your Epic Games password, fight fresh-profile CAPTCHAs, or run a command before clicking — the plugin automatically registers a Chrome/Edge Native Messaging host pointing to `dist/native-host.mjs` (zero background daemon, zero open ports):

1. **Install the tiny bundled extension once** (Chrome / Edge / Brave / Arc):
   - Open `chrome://extensions` (or `edge://extensions`)
   - Enable **Developer mode** → click **Load unpacked** → select the [`extension/`](extension/) folder in this repo.
   - *(Zero background workers, zero content scripts — only `cookies` + `nativeMessaging` for `fab.com`.)*
2. **Click 1 button anytime**:
   - Click the **Fab & Megascans MCP Connect** toolbar icon → click **Sync Fab Session**.
   - Chrome/Edge launches `dist/native-host.mjs` directly, syncs ONLY your `fab.com` cookies, verifies your session, and exits cleanly.
3. Done! Your session persists in an isolated local profile for weeks across Claude Code, Codex, and Antigravity. If it ever expires later, just click the extension button once again.

> **Alternative methods (no extension needed)**:
> - `node dist/cli.mjs register-extension` (manually re-register the Native Messaging host)
> - `node dist/cli.mjs login --from-browser` (uses Chrome/Edge `chrome://inspect/#remote-debugging`)
> - `node dist/cli.mjs import-session` (paste a `fab.com` `Copy as cURL` or `Cookie:` header via stdin from any browser)
> - `node dist/cli.mjs login --browser-window` (standalone clean Chrome/Edge login window)

## MCP Tools

| Tool | Purpose |
| :--- | :--- |
| `fab_auth_status` | Check whether the local Fab.com browser session is authenticated. |
| `fab_login` | Sync your already logged-in `fab.com` browser session via the 1-click companion extension (or `sync_browser` / `browser_window`). |
| `fab_search` | Search Fab.com listings (defaults to `seller="Quixel Megascans"`, `listingType="3d-model"`, `freeOnly=true`; supports `material`, `decal`, `hdri`, `audio`, `vfx`, `animation`, `tool-and-plugin`, `game-template`, `plant`, or `all`). |
| `fab_library` | List and search assets already owned in your Fab.com Library (including purchased paid packs and previously claimed assets). |
| `fab_inspect` | Inspect a listing's metadata, entitlement (`free` / `already_owned` / `paid`), available files (`fileUid`, `sizeMB`, format, tier, and `direct_file` vs `ue_manifest`), and save a local preview thumbnail. |
| `fab_download` | Download a free or owned asset (by `format`/`tier` or exact `fileUid`) into the shared local cache and optionally copy it into a project `outputDir`. |
| `fab_cache_list` | Search and list previously downloaded assets on disk for offline reuse. |

## CLI Usage

```bash
node dist/cli.mjs status
node dist/cli.mjs login
node dist/cli.mjs search "concrete pillar" --category buildings-architecture --limit 8 --thumbnails
node dist/cli.mjs library "bridge" --limit 10
node dist/cli.mjs inspect <listing-uid-or-url>
node dist/cli.mjs download <listing-uid-or-url> --format gltf --tier medium --out ./assets
node dist/cli.mjs download <listing-uid-or-url> --file-uid <file-uid-from-inspect> --out ./assets
node dist/cli.mjs cache "concrete"
```

## Configuration (Environment Variables)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `FAB_DATA_DIR` | OS app data dir (`%LOCALAPPDATA%\fab-megascans-mcp` on Windows) | Base folder storing `browser-profile/`, `thumbnails/`, and default `cache/`. |
| `FAB_CACHE_DIR` | `<FAB_DATA_DIR>/cache` | Shared local asset cache directory (`assets/` + `index.json`). |
| `FAB_BROWSER_PATH` | Auto-detected Chrome/Edge/Brave/Chromium | Explicit path to Chromium-based browser executable. |
| `FAB_HEADLESS` | `true` | Run background search/download sessions headlessly (`false` to show the browser). |
| `FAB_REQUEST_INTERVAL_MS` | `600` | Minimum polite spacing in milliseconds between Fab API requests. |
| `FAB_LOGIN_TIMEOUT_MS` | `300000` | Interactive login wait timeout (ms). |
| `FAB_REQUEST_TIMEOUT_MS` | `30000` | Per-request timeout (ms). |

## Disclaimer & Compliance

This tool is an independent open-source utility and is not affiliated with or endorsed by Epic Games or Quixel. It operates strictly on your own authenticated browser session, only downloads assets that are free or already owned by your account, enforces polite request pacing, and never bypasses authentication or anti-bot checks. Please review and comply with [Fab's Terms of Service](https://www.fab.com/terms) and the applicable asset license before using downloaded assets in your projects.

## Development

```bash
npm install
npm run verify
node install.mjs --check
```
