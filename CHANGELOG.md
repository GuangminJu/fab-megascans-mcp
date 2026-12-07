# Changelog

## 0.1.0 — 2026-12-07

- Initial cross-platform release for **Claude Code**, **OpenAI Codex / ChatGPT**, and **Antigravity (AGY)**.
- Prebuilt zero-dependency single-file MCP server (`dist/server.mjs`) and CLI (`dist/cli.mjs`).
- Seven MCP tools: `fab_auth_status`, `fab_login`, `fab_search`, `fab_library`, `fab_inspect`, `fab_download`, and `fab_cache_list`.
- Supports exact `fileUid` download, `texture` / `blender` formats, real `/i/users/me/listings-states` ownership detection, and explicit UE chunked-manifest classification.
- Bundled 1-click Chrome/Edge companion extension (`extension/`) with deterministic extension ID and automatic Chrome Native Messaging host registration (`dist/native-host.mjs`) so users can sync anytime with 1 click without calling `fab_login` first.
- Transactional local shared cache with SHA-256 verification, Zip-Slip protection, and `asset-manifest.json`.
- Strict safety guardrails: blocks unowned paid assets and never bypasses Cloudflare or login verification.
