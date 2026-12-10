// Puts the game back together as one HTML file, with every stylesheet, script
// and font inlined, so it opens offline with a double click and deploys as a
// single static file.
//
//   node build.mjs            writes dist/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const inlineAssets = (text) =>
  text.replace(/@asset\(([^)]+)\)/g, (_, p) => 'data:font/woff2;base64,' + readFileSync(join(root, p)).toString('base64'));

const html = read('src/index.html').replace(/\/\*@include ([^*]+)\*\//g, (_, p) => inlineAssets(read(p.trim())));
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0), 'KB');
