import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import { parseExtensionSyncPayload, type SecretFabCookieJar } from './cookie-parser.js';

export const NATIVE_HOST_NAME = 'io.github.guangminju.fab_megascans_mcp';
export const EXTENSION_ID = 'pekjobjnmoenbmjgoiocdobkfnlejoca';
export const EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}/`;

const MAX_NATIVE_MESSAGE_BYTES = 1024 * 1024;

export type NativeMessageRequest =
  | { readonly type: 'ping' }
  | { readonly type: 'sync'; readonly cookies: SecretFabCookieJar };

export function encodeNativeMessage(payload: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  const header = Buffer.alloc(4);
  header.writeUInt32LE(body.length, 0);
  return Buffer.concat([header, body]);
}

export function decodeNativeMessage(buffer: Buffer): Result<
  { readonly message: unknown; readonly bytesConsumed: number },
  'incomplete' | FabError
> {
  if (buffer.length < 4) return err('incomplete');
  const length = buffer.readUInt32LE(0);
  if (length === 0 || length > MAX_NATIVE_MESSAGE_BYTES) {
    return err({
      kind: 'parse_error',
      endpoint: 'native-messaging',
      message: `Invalid native message length: ${length} bytes.`,
    });
  }
  if (buffer.length < 4 + length) return err('incomplete');

  const rawText = buffer.subarray(4, 4 + length).toString('utf8');
  try {
    return ok({
      message: JSON.parse(rawText),
      bytesConsumed: 4 + length,
    });
  } catch (error) {
    return err({
      kind: 'parse_error',
      endpoint: 'native-messaging',
      message: `Malformed JSON in native message: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
}

export function parseNativeRequest(raw: unknown): Result<NativeMessageRequest, FabError> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return err({
      kind: 'parse_error',
      endpoint: 'native-messaging',
      message: 'Native message must be a JSON object.',
    });
  }

  const type = (raw as { type?: unknown }).type;
  if (type === 'ping') {
    return ok({ type: 'ping' });
  }
  if (type === 'sync') {
    const jar = parseExtensionSyncPayload(raw);
    if (!jar.ok) return jar;
    return ok({ type: 'sync', cookies: jar.value });
  }

  return err({
    kind: 'parse_error',
    endpoint: 'native-messaging',
    message: `Unsupported native message type: ${String(type)}`,
  });
}

export function buildNativeHostManifest(executablePath: string, extraAllowedOrigins: readonly string[] = []): {
  readonly name: string;
  readonly description: string;
  readonly path: string;
  readonly type: 'stdio';
  readonly allowed_origins: readonly string[];
} {
  const origins = [EXTENSION_ORIGIN];
  for (const extra of extraAllowedOrigins) {
    const trimmed = extra.trim();
    if (trimmed.startsWith('chrome-extension://') && trimmed.endsWith('/') && !origins.includes(trimmed)) {
      origins.push(trimmed);
    }
  }
  return {
    name: NATIVE_HOST_NAME,
    description: 'Native messaging host for Fab & Quixel Megascans MCP 1-click session sync.',
    path: executablePath,
    type: 'stdio',
    allowed_origins: origins,
  };
}
