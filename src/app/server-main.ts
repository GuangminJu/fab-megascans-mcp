import { homedir } from 'node:os';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { parseConfig } from '../core/config-parser.js';
import { assertNever } from '../domain/result.js';
import { FabGateway } from '../infra/fab-gateway.js';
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
