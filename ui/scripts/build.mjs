// Builds dist/index.html: one file with the CSS and scripts inlined. No server, no dependencies.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(root, 'src', p), 'utf8');
// Order matters: data and icons first, the shell next, then screens, then the entry point.
const JS = ['data', 'gen', 'icons', 'app', 'ui', 'list', 'lists', 'gap', 'credential', 'main'].map((n) => read(`js/${n}.js`)).join('\n');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const html = read('index.html').replace('/*@css*/', () => read('css/app.css')).replace('/*@js*/', () => safe(JS));
mkdirSync(path.join(root, 'dist'), { recursive: true });
writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('wrote dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
