import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Copies non-TS runtime files into dist/ so Sails can lift from there.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['.sailsrc'];

mkdirSync(join(root, 'dist'), { recursive: true });
for (const file of files) {
  copyFileSync(join(root, file), join(root, 'dist', file));
}
