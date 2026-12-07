import { createHash } from 'node:crypto';
import { createWriteStream, mkdirSync, openSync, readSync, closeSync, renameSync, rmSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import yauzl from 'yauzl';
import type { FabError } from '../domain/fab-types.js';
import { err, ok, type Result } from '../domain/result.js';
import type { SignedDownloadUrl } from '../domain/values.js';

export interface DownloadedArchive {
  readonly path: string;
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly suggestedFileName?: string;
}

export interface ArchiveDownloader {
  download(url: SignedDownloadUrl, destPath: string, timeoutMs: number): Promise<Result<DownloadedArchive, FabError>>;
  extractIfZip(archivePath: string, extractDir: string): Promise<Result<readonly string[], FabError>>;
}

function parseContentDispositionFilename(header: string | null): string | undefined {
  if (!header) return undefined;
  const utf8Match = /filename\*=UTF-8''([^;\r\n]+)/i.exec(header);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/[/\\]/g, '_');
    } catch {
      return utf8Match[1].replace(/[/\\]/g, '_');
    }
  }
  const asciiMatch = /filename="?([^";\r\n]+)"?/i.exec(header);
  return asciiMatch?.[1]?.replace(/[/\\]/g, '_');
}

function isZipMagic(filePath: string): boolean {
  const fd = openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(4);
    const bytesRead = readSync(fd, header, 0, 4, 0);
    return (
      bytesRead === 4 &&
      header[0] === 0x50 &&
      header[1] === 0x4b &&
      (header[2] === 0x03 || header[2] === 0x05 || header[2] === 0x07) &&
      (header[3] === 0x04 || header[3] === 0x06 || header[3] === 0x08)
    );
  } finally {
    closeSync(fd);
  }
}

export function resolveSafeZipEntryPath(rootDir: string, entryFileName: string): Result<string, FabError> {
  if (entryFileName.includes('\0') || entryFileName.startsWith('/') || entryFileName.startsWith('\\')) {
    return err({
      kind: 'io_error',
      message: `Refused unsafe archive entry path: ${entryFileName}`,
    });
  }
  const normalizedRoot = resolve(rootDir);
  const resolvedEntry = resolve(normalizedRoot, entryFileName);
  if (resolvedEntry !== normalizedRoot && !resolvedEntry.startsWith(normalizedRoot + sep)) {
    return err({
      kind: 'io_error',
      message: `Refused archive entry escaping destination directory: ${entryFileName}`,
    });
  }
  return ok(resolvedEntry);
}

export class DefaultArchiveDownloader implements ArchiveDownloader {
  async download(
    url: SignedDownloadUrl,
    destPath: string,
    timeoutMs: number,
  ): Promise<Result<DownloadedArchive, FabError>> {
    mkdirSync(dirname(destPath), { recursive: true });
    const partPath = `${destPath}.part-${process.pid}-${Date.now()}`;

    try {
      const response = await fetch(url.toRequestUrl(), {
        redirect: 'follow',
        signal: AbortSignal.timeout(Math.max(timeoutMs, 120_000)),
      });

      if (!response.ok || !response.body) {
        return err({
          kind: 'network_error',
          message: `CDN download from ${url.host()} failed with HTTP ${response.status}.`,
        });
      }

      const hash = createHash('sha256');
      let sizeBytes = 0;
      const nodeReadable = Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]);
      nodeReadable.on('data', (chunk: Buffer) => {
        sizeBytes += chunk.length;
        hash.update(chunk);
      });

      const out = createWriteStream(partPath);
      await pipeline(nodeReadable, out);

      if (sizeBytes === 0) {
        rmSync(partPath, { force: true });
        return err({
          kind: 'network_error',
          message: `CDN download from ${url.host()} produced an empty file.`,
        });
      }

      renameSync(partPath, destPath);
      return ok({
        path: destPath,
        sizeBytes,
        sha256: hash.digest('hex'),
        suggestedFileName: parseContentDispositionFilename(response.headers.get('content-disposition')),
      });
    } catch (error) {
      rmSync(partPath, { force: true });
      return err({
        kind: 'network_error',
        message: `Download from ${url.host()} failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async extractIfZip(archivePath: string, extractDir: string): Promise<Result<readonly string[], FabError>> {
    try {
      if (!isZipMagic(archivePath)) {
        return ok([]);
      }
    } catch (error) {
      return err({
        kind: 'io_error',
        message: `Failed to inspect downloaded archive header: ${error instanceof Error ? error.message : String(error)}`,
      });
    }

    mkdirSync(extractDir, { recursive: true });
    const extracted: string[] = [];

    return new Promise((resolvePromise) => {
      yauzl.open(archivePath, { lazyEntries: true }, (openErr, zipFile) => {
        if (openErr || !zipFile) {
          resolvePromise(
            err({
              kind: 'io_error',
              message: `Failed to open ZIP archive: ${openErr?.message ?? 'unknown error'}`,
            }),
          );
          return;
        }

        let failed = false;
        const fail = (error: FabError) => {
          if (failed) return;
          failed = true;
          try {
            zipFile.close();
          } catch {
            // Ignore close errors during abort.
          }
          resolvePromise(err(error));
        };

        zipFile.on('error', (zipErr) => {
          fail({ kind: 'io_error', message: `ZIP read error: ${zipErr.message}` });
        });

        zipFile.on('entry', (entry: yauzl.Entry) => {
          if (failed) return;
          const safePath = resolveSafeZipEntryPath(extractDir, entry.fileName);
          if (!safePath.ok) {
            fail(safePath.error);
            return;
          }

          if (/\/$/.test(entry.fileName)) {
            try {
              mkdirSync(safePath.value, { recursive: true });
              zipFile.readEntry();
            } catch (dirErr) {
              fail({
                kind: 'io_error',
                message: `Failed creating archive directory: ${dirErr instanceof Error ? dirErr.message : String(dirErr)}`,
              });
            }
            return;
          }

          zipFile.openReadStream(entry, (streamErr, readStream) => {
            if (streamErr || !readStream) {
              fail({
                kind: 'io_error',
                message: `Failed reading archive entry ${entry.fileName}: ${streamErr?.message ?? 'unknown'}`,
              });
              return;
            }

            try {
              mkdirSync(dirname(safePath.value), { recursive: true });
              const writeStream = createWriteStream(safePath.value);
              readStream.on('error', (e) => fail({ kind: 'io_error', message: e.message }));
              writeStream.on('error', (e) => fail({ kind: 'io_error', message: e.message }));
              writeStream.on('finish', () => {
                extracted.push(relative(extractDir, safePath.value).replace(/\\/g, '/'));
                zipFile.readEntry();
              });
              readStream.pipe(writeStream);
            } catch (writeErr) {
              fail({
                kind: 'io_error',
                message: `Failed extracting ${entry.fileName}: ${writeErr instanceof Error ? writeErr.message : String(writeErr)}`,
              });
            }
          });
        });

        zipFile.on('end', () => {
          if (!failed) {
            resolvePromise(ok(extracted));
          }
        });

        zipFile.readEntry();
      });
    });
  }
}
