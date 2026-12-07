import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { parseConfig } from '../core/config-parser.js';
import { assertNever } from '../domain/result.js';
import { FabGateway } from '../infra/fab-gateway.js';
import { registerNativeMessagingHost } from '../infra/native-host-installer.js';
import { AssetService } from './asset-service.js';
import { createFabMcpServer } from './mcp-server.js';

const parsedConfig = parseConfig(process.env, process.platform, homedir());
if (!parsedConfig.ok) {
  const err = parsedConfig.error;
  switch (err.kind) {
    case 'invalid_data_dir':
    case 'invalid_browser_path':
    case 'invalid_boolean':
      console.error(`Invalid configuration ${err.key}="${err.value}"`);
      break;
    case 'invalid_number':
      console.error(`Invalid numeric configuration ${err.key}="${err.value}" (expected ${err.min}..${err.max})`);
      break;
    default:
      assertNever(err);
  }
  process.exit(1);
}

// Auto-register Chrome/Edge Native Messaging host pointing to the sibling dist/native-host.mjs
// so the companion browser extension can sync anytime without calling fab_login first.
const siblingNativeHost = join(dirname(fileURLToPath(import.meta.url)), 'native-host.mjs');
if (existsSync(siblingNativeHost) && process.env.FAB_SKIP_NATIVE_HOST_REGISTER !== '1') {
  registerNativeMessagingHost({
    dataDir: parsedConfig.value.dataDir.toString(),
    nativeHostScriptPath: siblingNativeHost,
  });
}

const gateway = new FabGateway({ config: parsedConfig.value });
const service = new AssetService({ config: parsedConfig.value, gateway });
const server = createFabMcpServer(service, '0.1.0');
const transport = new StdioServerTransport();

let shuttingDown = false;
const shutdown = async () => {
  if (shuttingDown) return;
  shuttingDown = true;
  await service.close();
  process.exit(0);
};

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
process.stdin.on('end', () => {
  void shutdown();
});

await server.connect(transport);
