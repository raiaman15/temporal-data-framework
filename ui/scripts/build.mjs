// Builds dist/index.html: one file with the CSS, scripts and templates inlined.
// Hero images are copied next to it from the design (design/canvas/img) so the file works offline.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const screens = readdirSync(path.join(root, 'src/screens')).filter((f) => f.endsWith('.js')).sort();
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const templates = {};
for (const n of ['page', 'rundetail', 'sidenav', 'topbar']) templates[n] = read(`src/templates/${n}.html`);
const js = [
  'src/engine.js', 'src/nav.js', 'src/base.js', ...screens.map((f) => 'src/screens/' + f),
].map((f) => read(f)).join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Temporal data framework</title>
<style>${read('src/tokens.css')}\n${read('src/app.css')}</style>
</head>
<body>
<div id="app"></div>
<script>window.TDF_TEMPLATES = ${safe(JSON.stringify(templates))};</script>
<script>${safe(js)}\n${safe(read('src/app.js'))}</script>
</body>
</html>
`;
mkdirSync(path.join(root, 'dist'), { recursive: true });
writeFileSync(path.join(root, 'dist/index.html'), html);
cpSync(path.join(root, '..', 'design', 'canvas', 'img'), path.join(root, 'dist', 'img'), { recursive: true });
console.log('wrote dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
