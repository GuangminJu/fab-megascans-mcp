# fab-megascans-mcp

[![license](https://img.shields.io/badge/license-MIT-444)](LICENSE)

[English](README.md) | 简体中文

面向 **Claude Code**、**OpenAI Codex / ChatGPT** 和 **Antigravity (AGY)** 的跨平台 **MCP 插件 + CLI**：用户只需在真实浏览器里登录一次 Fab.com，之后 AI 在任何项目中需要 3D 模型时，都可以直接搜索 Quixel Megascans 与 Fab.com、查看本地缩略图挑选模型，并自动下载 **免费或账号已拥有** 的 glTF / FBX / USD / OBJ 与 PBR 贴图到共享缓存或项目目录。

## 核心特性

- **一仓三端原生安装**：内置 **Claude Code**（`.claude-plugin/`）、**OpenAI Codex / ChatGPT**（`.codex-plugin/` + `.agents/plugins/`）和 **Antigravity**（`plugin.json` + `mcp_config.json`）三套标准插件清单与共用 `SKILL.md`，同时兼容 Claude Desktop / Cursor / Windsurf 等任意标准 MCP 客户端。
- **零 `node_modules` 安装**：仓库直接提交 `esbuild` 打包的单文件 `dist/server.mjs` 和 `dist/cli.mjs`，仅需 **Node.js 18+** 和本机已装的 **Chrome / Edge / Brave / Chromium**（无需下载几百 MB 的 Playwright 浏览器）。
- **一次登录、长期复用**：通过独立 Profile 目录启动你本机的 Chrome/Edge 完成一次真实 Epic 登录，不接触任何账号密码。
- **跨项目共享事务缓存**：下载先写入 `.part` 校验 SHA-256，解压带 Zip-Slip 路径防护，并原子提交 `asset-manifest.json` 与 `index.json`；相同模型跨项目秒级复用。
- **支持多模态 AI 看图选模**：`fab_search` 和 `fab_inspect` 可把预览缩略图缓存到本地，AI 先看外观再决定是否下载大包。
- **严格的安全与合规边界**：
  - **绝不绕过** Cloudflare、人机验证或登录校验——遇到验证立即返回 `VERIFICATION_REQUIRED`，提示用户打开可见浏览器手动完成。
  - **绝不自动购买付费资产**——遇到未拥有的付费资产直接拒绝（`PAID_ASSET_BLOCKED`）。
  - **绝不打印敏感凭据**——CSRF Token 与 CDN 签名链接在日志和序列化输出中强制脱敏。

## 前置依赖

- **Node.js 18+**
- 本机已安装 **Google Chrome**、**Microsoft Edge**、**Brave** 或 **Chromium**（也可用 `FAB_BROWSER_PATH` 手动指定）
- 一个 **Epic Games / Fab.com** 账号

## 安装方式

### 1. Claude Code

```bash
claude plugin marketplace add GuangminJu/fab-megascans-mcp
claude plugin install fab-megascans-mcp@fab-megascans-mcp
```

或在 Claude Code 对话中输入：

```text
/plugin marketplace add GuangminJu/fab-megascans-mcp
/plugin install fab-megascans-mcp@fab-megascans-mcp
```

### 2. OpenAI Codex / ChatGPT Codex

```bash
codex plugin marketplace add https://github.com/GuangminJu/fab-megascans-mcp
codex plugin add fab-megascans-mcp@fab-megascans-mcp
```

或克隆仓库后一键安装：

```bash
git clone https://github.com/GuangminJu/fab-megascans-mcp.git
cd fab-megascans-mcp
node install.mjs codex
```

### 3. Antigravity (AGY)

```bash
agy plugin install https://github.com/GuangminJu/fab-megascans-mcp
```

或克隆仓库后一键安装：

```bash
git clone https://github.com/GuangminJu/fab-megascans-mcp.git
cd fab-megascans-mcp
node install.mjs agy
```

### 4. 其他 MCP 客户端（Claude Desktop / Cursor / Windsurf）

```json
{
  "mcpServers": {
    "fab-megascans-mcp": {
      "command": "node",
      "args": ["/你的绝对路径/fab-megascans-mcp/dist/server.mjs"]
    }
  }
}
```

### 一次登录（点 1 下扩展直连同步，无需先调用 `fab_login`）

不需要重新输入 Epic 密码、不需要先让 AI 调 `fab_login`、也零后台常驻端口——插件安装或启动时会自动注册 Chrome/Edge Native Messaging 原生宿主：

1. **装一次仓库自带的极简浏览器扩展**（支持 Chrome / Edge / Brave / Arc）：
   - 地址栏打开 `chrome://extensions`（Edge 打开 `edge://extensions`）
   - 打开右上角 **开发者模式** → 点 **加载已解压的扩展程序** → 选择仓库里的 [`extension/`](extension/) 目录。
   - *(无后台常驻脚本、不注入任何网页，仅申请 `fab.com` Cookie 与本机 Native Messaging 权限。)*
2. **随时点 1 下完成同步**：
   - 点一下浏览器右上角的 **Fab & Megascans MCP** 扩展图标 → 点 **「一键同步登录态」**。
   - 浏览器会直接拉起本机 `dist/native-host.mjs` 完成仅 `fab.com` Cookie 的写入与验真，并立刻退出。
3. 完成！会话会持久化保存在本机隔离 Profile，**Claude Code / Codex / AGY 三端共用**；未来哪天会话自然过期，只需再点一下扩展按钮即可刷新。

> **其他方式**：
> - `node dist/cli.mjs register-extension`（手动重新注册 Chrome/Edge Native Messaging 宿主）
> - `node dist/cli.mjs login --from-browser`（复用 Chrome/Edge 的 `chrome://inspect/#remote-debugging`）
> - `Get-Clipboard | node dist/cli.mjs import-session`（任意浏览器 F12 复制 `fab.com` 的 cURL 或 Cookie 导入）
> - `node dist/cli.mjs login --browser-window`（独立纯净窗口手动登录）

## MCP 工具一览

| 工具 | 作用 |
| :--- | :--- |
| `fab_auth_status` | 检查本机 Fab.com 浏览器登录状态 |
| `fab_login` | 通过 1 键配套扩展（或 `sync_browser` / `browser_window`）同步登录态 |
| `fab_search` | 搜索 Fab 资产（默认 `seller="Quixel Megascans"`、`listingType="3d-model"`、`freeOnly=true`，支持 `material` / `decal` / `hdri` / `audio` / `vfx` / `animation` / `tool-and-plugin` / `game-template` / `plant` / `all`；传 `seller="all"` 可搜全站） |
| `fab_library` | 列出并搜索你 Fab 账号 Library 中**已拥有/已购买**的全部资产 |
| `fab_inspect` | 查看模型详情、免费/已拥有状态、所有可选文件（含 `fileUid`、`sizeMB`、格式、精度及 `direct_file`/`ue_manifest` 标识），并下载本地预览缩略图 |
| `fab_download` | 按 `format`/`tier` 或精确 `fileUid` 下载免费或已拥有资产到本地共享缓存（可选复制到指定项目 `outputDir`） |
| `fab_cache_list` | 检索本地已缓存的资产，跨项目离线秒复用 |

## 命令行（CLI）用法

```bash
node dist/cli.mjs status
node dist/cli.mjs login
node dist/cli.mjs search "concrete building" --category buildings-architecture --limit 8 --thumbnails
node dist/cli.mjs library "cement" --limit 10
node dist/cli.mjs inspect <listing-uid-或-网址>
node dist/cli.mjs download <listing-uid-或-网址> --format gltf --tier medium --out ./assets
node dist/cli.mjs download <listing-uid-或-网址> --file-uid <inspect返回的fileUid> --out ./assets
node dist/cli.mjs cache "concrete"
```

## 环境变量配置

| 变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `FAB_DATA_DIR` | 系统应用数据目录（Windows 为 `%LOCALAPPDATA%\fab-megascans-mcp`） | 存放 `browser-profile/`、`thumbnails/` 和默认 `cache/` |
| `FAB_CACHE_DIR` | `<FAB_DATA_DIR>/cache` | 本地共享资产缓存目录（`assets/` + `index.json`） |
| `FAB_BROWSER_PATH` | 自动探测本机 Chrome / Edge / Brave / Chromium | 手动指定浏览器可执行文件路径 |
| `FAB_HEADLESS` | `true` | 后台检索/下载是否使用无头模式（设为 `false` 可显示窗口） |
| `FAB_REQUEST_INTERVAL_MS` | `600` | 相邻 Fab 请求的最小间隔毫秒数（礼貌限速） |
| `FAB_LOGIN_TIMEOUT_MS` | `300000` | 交互登录等待超时（毫秒） |
| `FAB_REQUEST_TIMEOUT_MS` | `30000` | 单次接口请求超时（毫秒） |

## 合规与免责声明

本项目为独立开源工具，与 Epic Games 或 Quixel 无官方关联。工具仅操作用户本机合法登录的浏览器会话，仅下载免费或账号已拥有资产，严格限速且绝不绕过人机校验或权限控制。使用下载的模型前请遵守 [Fab 服务条款](https://www.fab.com/terms) 及对应资产授权协议。

## 本地开发与验证

```bash
npm install
npm run verify
node install.mjs --check
```
