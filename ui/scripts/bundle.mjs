// Inlines the CSS and scripts into one HTML file: dist/prototype.html.
// Open that file in any browser, or share it, with no server needed.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(root, p), 'utf8');
let html = read('index.html');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('missing ' + from); html = html.replace(from, () => to); };
swap('<link rel="stylesheet" href="dist/app.css">', `<style>${read('dist/app.css')}</style>`);
swap('<script src="src/data.js"></script>', `<script>${read('src/data.js')}</script>`);
swap('<script src="src/app.js"></script>', `<script>${read('src/app.js')}</script>`);
swap('</title>', '</title>\n  <meta name="claude:search" content="Clickable prototype of a data operations console for pipelines that run on Temporal. Browse an asset graph, partitions, runs, backfills, checks, automation and a migration tracker. Admin dashboard style with a sidebar, dark mode and a command palette. All data is sample data.">');
writeFileSync(path.join(root, 'dist/prototype.html'), html);
console.log('wrote dist/prototype.html', (html.length / 1024).toFixed(0) + ' KB');
