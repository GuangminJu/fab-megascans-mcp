import { homedir } from 'node:os';
import { parseConfig } from '../core/config-parser.js';
import {
  decodeNativeMessage,
  encodeNativeMessage,
  parseNativeRequest,
} from '../core/native-messaging.js';
import { assertNever } from '../domain/result.js';
import { FabGateway } from '../infra/fab-gateway.js';

function writeNativeResponse(payload: unknown): void {
  process.stdout.write(encodeNativeMessage(payload));
}

function readOneNativeMessage(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);

    const onData = (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      const decoded = decodeNativeMessage(buffer);
      if (decoded.ok || decoded.error !== 'incomplete') {
        cleanup();
        resolve(buffer);
      }
    };

    const onEnd = () => {
      cleanup();
      resolve(buffer);
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      process.stdin.off('data', onData);
      process.stdin.off('end', onEnd);
      process.stdin.off('error', onError);
    };

    process.stdin.on('data', onData);
    process.stdin.once('end', onEnd);
    process.stdin.once('error', onError);
  });
}

async function main(): Promise<void> {
  const parsedConfig = parseConfig(process.env, process.platform, homedir());
  if (!parsedConfig.ok) {
    writeNativeResponse({ ok: false, error: 'Invalid local configuration for fab-megascans-mcp.' });
    return;
  }

  let rawBuffer: Buffer;
  try {
    rawBuffer = await readOneNativeMessage();
  } catch (error) {
    writeNativeResponse({
      ok: false,
      error: `Failed reading native message: ${error instanceof Error ? error.message : String(error)}`,
    });
    return;
  }

  const decoded = decodeNativeMessage(rawBuffer);
  if (!decoded.ok) {
    writeNativeResponse({
      ok: false,
      error: decoded.error === 'incomplete' ? 'Incomplete native message.' : decoded.error.message,
    });
    return;
  }

  const request = parseNativeRequest(decoded.value.message);
  if (!request.ok) {
    writeNativeResponse({ ok: false, error: request.error.message });
    return;
  }

  switch (request.value.type) {
    case 'ping': {
      writeNativeResponse({
        ok: true,
        service: 'fab-megascans-mcp',
        version: '0.1.0',
        mode: 'native',
      });
      return;
    }
    case 'sync': {
      const gateway = new FabGateway({ config: parsedConfig.value, idleCloseMs: 0 });
      try {
        const verified = await gateway.installSyncedCookies(request.value.cookies);
        if (!verified.ok) {
          writeNativeResponse({ ok: false, error: verified.error.message });
          return;
        }
        const accountName =
          verified.value.status === 'authenticated' ? verified.value.accountName : undefined;
        writeNativeResponse({
          ok: true,
          mode: 'native',
          syncedCookieCount: request.value.cookies.count(),
          accountName,
        });
      } finally {
        await gateway.close();
      }
      return;
    }
    default:
      assertNever(request.value);
  }
}

await main();
