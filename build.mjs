import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

const banner = [
  '#!/usr/bin/env node',
  'import { createRequire as __createRequire } from "node:module";',
  'const require = __createRequire(import.meta.url);',
].join('\n');

const shared = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  sourcemap: false,
  minify: false,
  banner: { js: banner },
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ['src/app/server-main.ts'],
    outfile: 'dist/server.mjs',
  }),
  build({
    ...shared,
    entryPoints: ['src/app/cli-main.ts'],
    outfile: 'dist/cli.mjs',
  }),
  build({
    ...shared,
    entryPoints: ['src/app/native-host-main.ts'],
    outfile: 'dist/native-host.mjs',
  }),
]);

console.log('Built dist/server.mjs, dist/cli.mjs, and dist/native-host.mjs');
