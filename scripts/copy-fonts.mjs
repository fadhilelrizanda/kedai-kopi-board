import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'fonts');

const fonts = [
  ['@fontsource/fraunces/files/fraunces-latin-600-normal.woff2', 'fraunces-latin-600-normal.woff2'],
  ['@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2', 'dm-sans-latin-400-normal.woff2'],
  ['@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2', 'dm-sans-latin-500-normal.woff2'],
  ['@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2', 'dm-sans-latin-700-normal.woff2'],
];

mkdirSync(outDir, { recursive: true });

for (const [source, target] of fonts) {
  copyFileSync(require.resolve(source), join(outDir, target));
}

console.log(`Menyalin ${fonts.length} berkas font ke public/fonts.`);
