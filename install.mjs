#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_NAME = 'fab-megascans-mcp';
const EXPECTED_TOOLS = [
  'fab_auth_status',
  'fab_login',
  'fab_search',
  'fab_library',
  'fab_inspect',
  'fab_download',
  'fab_cache_list',
];

const USAGE = `Usage: node install.mjs [agy|claude|codex|all] [--check]

Targets:
  agy      Install native plugin into ~/.gemini/config/plugins/${PLUGIN_NAME}
  claude   Install into Claude Code via \`claude plugin marketplace add\` & \`install\`
  codex    Install skill into ~/.codex/skills and register MCP via \`codex mcp add\`
  all      Install into every detected host (agy, claude, codex)

Options:
  --check  Verify dist/server.mjs exposes all 7 MCP tools without modifying host config
`;

const repoRoot = dirname(fileURLToPath(import.meta.url));
const runtimeFiles = [
  'dist/server.mjs',
  'dist/cli.mjs',
  'dist/native-host.mjs',
  'extension/manifest.json',
  'extension/popup.html',
  'extension/popup.js',
  'extension/icons/icon16.png',
  'extension/icons/icon48.png',
  'extension/icons/icon128.png',
  'plugin.json',
  'mcp_config.json',
  '.mcp.json',
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
  '.codex-plugin/plugin.json',
  '.agents/plugins/marketplace.json',
  'skills/fab-megascans/SKILL.md',
  'assets/logo.svg',
  'README.md',
  'README.zh-CN.md',
  'LICENSE',
];

function assertPrebuiltFiles() {
  for (const rel of runtimeFiles) {
    const full = join(repoRoot, rel);
    if (!existsSync(full)) {
      throw new Error(`Missing required release file: ${rel}. Run \`npm run build\` first.`);
    }
  }
}

function verifyMcpServer(serverPath) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [serverPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, FAB_SKIP_NATIVE_HOST_REGISTER: '1' },
    });

    let buffer = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`MCP verification timed out after 10s. stderr: ${stderr}`));
    }, 10_000);

    const cleanup = () => {
      clearTimeout(timer);
      try {
        child.kill();
      } catch {
        // Ignore cleanup failure.
      }
    };

    const send = (msg) => {
      child.stdin.write(`${JSON.stringify(msg)}\n`);
    };

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let idx = buffer.indexOf('\n');
      while (idx !== -1) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (line.length > 0) {
          try {
            const msg = JSON.parse(line);
            if (msg.id === 1) {
              send({ jsonrpc: '2.0', method: 'notifications/initialized' });
              send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
            } else if (msg.id === 2) {
              const names = (msg.result?.tools ?? []).map((t) => t.name);
              const missing = EXPECTED_TOOLS.filter((name) => !names.includes(name));
              cleanup();
              if (missing.length > 0) {
                reject(new Error(`MCP server is missing expected tools: ${missing.join(', ')}`));
              } else {
                resolvePromise(names);
              }
              return;
            }
          } catch {
            // Ignore non-JSON lines.
          }
        }
        idx = buffer.indexOf('\n');
      }
    });

    child.on('error', (error) => {
      cleanup();
      reject(error);
    });

    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'fab-megascans-installer', version: '0.1.0' },
      },
    });
  });
}

function copyRuntimeBundle(targetDir) {
  // Overwrite files in place without removing targetDir so upgrades succeed on Windows even if a host holds cwd open.
  mkdirSync(targetDir, { recursive: true });
  for (const rel of runtimeFiles) {
    const src = join(repoRoot, rel);
    const dst = join(targetDir, rel);
    mkdirSync(dirname(dst), { recursive: true });
    cpSync(src, dst, { force: true });
  }
}

function runHostCli(command, args) {
  const isWin = process.platform === 'win32';
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    shell: isWin,
  });
  return result;
}

function hasHostCli(command) {
  const res = runHostCli(command, ['--version']);
  return res.status === 0;
}

function installAgy() {
  const pluginDir = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME);
  copyRuntimeBundle(pluginDir);

  const resolvedServer = resolve(pluginDir, 'dist', 'server.mjs');
  writeFileSync(
    join(pluginDir, 'mcp_config.json'),
    `${JSON.stringify(
      {
        mcpServers: {
          [PLUGIN_NAME]: {
            command: 'node',
            args: [resolvedServer],
          },
        },
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  console.log(`[agy] Installed plugin bundle into ${pluginDir}`);
  console.log('[agy] Antigravity discovers it automatically on the next turn (never edits config.json).');
}

function installClaude() {
  if (!hasHostCli('claude')) {
    throw new Error('`claude` CLI was not found in PATH. Install Claude Code first.');
  }
  const runtimeDir = join(homedir(), `.${PLUGIN_NAME}`, 'installations', 'claude');
  copyRuntimeBundle(runtimeDir);

  const addRes = runHostCli('claude', ['plugin', 'marketplace', 'add', runtimeDir]);
  if (addRes.status !== 0 && !`${addRes.stderr}${addRes.stdout}`.toLowerCase().includes('already')) {
    throw new Error(`claude plugin marketplace add failed: ${addRes.stderr || addRes.stdout}`);
  }

  const installRes = runHostCli('claude', [
    'plugin',
    'install',
    `${PLUGIN_NAME}@${PLUGIN_NAME}`,
  ]);
  if (installRes.status !== 0) {
    throw new Error(`claude plugin install failed: ${installRes.stderr || installRes.stdout}`);
  }

  console.log(`[claude] Installed ${PLUGIN_NAME} from ${runtimeDir}`);
  console.log('[claude] Start a new Claude Code session to load the MCP tools and skill.');
}

function installCodex() {
  if (!hasHostCli('codex')) {
    throw new Error('`codex` CLI was not found in PATH. Install OpenAI Codex CLI first.');
  }
  const runtimeDir = join(homedir(), `.${PLUGIN_NAME}`, 'installations', 'codex');
  copyRuntimeBundle(runtimeDir);

  const skillTarget = join(homedir(), '.codex', 'skills', 'fab-megascans');
  rmSync(skillTarget, { recursive: true, force: true });
  mkdirSync(skillTarget, { recursive: true });
  cpSync(join(runtimeDir, 'skills', 'fab-megascans', 'SKILL.md'), join(skillTarget, 'SKILL.md'));

  runHostCli('codex', ['mcp', 'remove', PLUGIN_NAME]);
  const serverPath = resolve(runtimeDir, 'dist', 'server.mjs');
  const addRes = runHostCli('codex', ['mcp', 'add', PLUGIN_NAME, '--', 'node', serverPath]);
  if (addRes.status !== 0) {
    throw new Error(`codex mcp add failed: ${addRes.stderr || addRes.stdout}`);
  }

  console.log(`[codex] Registered MCP server and installed skill into ${skillTarget}`);
  console.log('[codex] Start a new Codex session to use the Fab & Megascans tools.');
}

function registerExtensionNativeHost(runtimeDir) {
  const cliPath = resolve(runtimeDir, 'dist', 'cli.mjs');
  const nativeHostPath = resolve(runtimeDir, 'dist', 'native-host.mjs');
  const res = spawnSync(process.execPath, [cliPath, 'register-extension', '--native-host', nativeHostPath], {
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    console.warn(`[extension] Warning: could not register Native Messaging host: ${res.stderr || res.stdout}`);
    return;
  }
  console.log(`[extension] Registered Chrome/Edge Native Messaging host -> ${nativeHostPath}`);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(USAGE);
    return;
  }

  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 18) {
    throw new Error(`Node.js 18+ is required (found ${process.versions.node}).`);
  }

  assertPrebuiltFiles();

  const checkOnly = argv.includes('--check');
  const targets = argv.filter((a) => !a.startsWith('--'));
  const serverPath = join(repoRoot, 'dist', 'server.mjs');

  const tools = await verifyMcpServer(serverPath);
  console.log(`Verified MCP server (${tools.length} tools): ${tools.join(', ')}`);

  if (checkOnly) return;

  const target = targets[0];
  if (!target || !['agy', 'claude', 'codex', 'all'].includes(target)) {
    throw new Error(`Please specify a host target.\n\n${USAGE}`);
  }

  let nativeHostRuntimeDir = repoRoot;
  if (target === 'agy') {
    installAgy();
    nativeHostRuntimeDir = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME);
  } else if (target === 'claude') {
    installClaude();
    nativeHostRuntimeDir = join(homedir(), `.${PLUGIN_NAME}`, 'installations', 'claude');
  } else if (target === 'codex') {
    installCodex();
    nativeHostRuntimeDir = join(homedir(), `.${PLUGIN_NAME}`, 'installations', 'codex');
  } else if (target === 'all') {
    installAgy();
    nativeHostRuntimeDir = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME);
    if (hasHostCli('claude')) installClaude();
    else console.log('[claude] Skipped (`claude` CLI not found in PATH).');
    if (hasHostCli('codex')) installCodex();
    else console.log('[codex] Skipped (`codex` CLI not found in PATH).');
  }

  registerExtensionNativeHost(nativeHostRuntimeDir);

  console.log('\nNext step (1-click sync from your existing Chrome/Edge):');
  console.log(`  1. Load unpacked extension from: ${join(nativeHostRuntimeDir, 'extension')}`);
  console.log('     (Open chrome://extensions or edge://extensions -> Developer mode -> Load unpacked)');
  console.log('  2. Click the extension icon anytime -> "Sync Fab Session" (1 click, done!)');
}

main().catch((error) => {
  console.error(`Installation failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
