// Loads the prototype in jsdom, visits every page and runs the main actions.
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html = readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<script src="src/data.js"></script>', () => `<script>${readFileSync(path.join(root, 'src/data.js'), 'utf8')}</script>`)
  .replace('<script src="src/app.js"></script>', () => `<script>${readFileSync(path.join(root, 'src/app.js'), 'utf8')}</script>`);
const errors = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://example.test/', pretendToBeVisual: true,
  beforeParse(w) { w.matchMedia = () => ({ matches: false }); w.scrollTo = () => {}; w.addEventListener('error', (e) => errors.push(e.message)); } });
const w = dom.window, d = w.document;
const go = (h) => { w.location.hash = h; w.TDF_APP.route(); };
const click = (sel) => { const el = d.querySelector(sel); if (!el) throw new Error('missing ' + sel); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return el; };
const ok = (cond, msg) => { if (!cond) { errors.push(msg); } else console.log('ok  ', msg); };

const pages = ['overview', 'graph', 'assets', 'runs', 'backfills', 'backfills/new', 'automation', 'checks', 'migration', 'asset/clean_support_tickets'];
for (const p of pages) { go('#/' + p); ok(d.querySelector('#view h1'), `page ${p} renders a heading`); }

go('#/assets'); ok(d.querySelectorAll('#assetRows tbody tr').length === 15, 'asset table lists 15 assets');
const aq = d.querySelector('#aq'); aq.value = 'sem_'; aq.dispatchEvent(new w.Event('input', { bubbles: true }));
ok(d.querySelectorAll('#assetRows tbody tr').length === 3, 'filter narrows to 3 semantic assets');

go('#/graph'); ok(d.querySelectorAll('#graph [data-node]').length === 15, 'graph draws 15 nodes');
d.querySelector('[data-node="clean_crm_accounts"]').dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true }));
ok(d.querySelector('#graphPanel').textContent.includes('clean_crm_accounts'), 'clicking a node opens its panel');
ok(d.querySelectorAll('#graph .graph-node.dim').length > 0, 'unrelated nodes dim on selection');

go('#/asset/clean_support_tickets');
ok(d.querySelectorAll('[data-part]').length === 60, 'partition grid shows 60 days');
click('[data-part="10"]'); d.querySelector('[data-part="15"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, shiftKey: true }));
ok(d.querySelector('#tabBody').textContent.includes('6 partitions selected'), 'shift-click selects a range');
for (const t of ['checks', 'runs', 'lineage', 'definition']) { click(`[data-tab="${t}"]`); ok(d.querySelector('#tabBody').innerHTML.length > 50, `tab ${t} renders`); }

go('#/runs'); const n0 = d.querySelectorAll('#runRows tbody tr').length;
click('[data-rs="failed"]'); const nf = d.querySelectorAll('#runRows tbody tr').length;
ok(nf > 0 && nf < n0, 'failed filter narrows runs');
click('#runRows tbody tr'); ok(!d.querySelector('#drawer').classList.contains('translate-x-full') && d.querySelector('#drawer').textContent.includes('Steps'), 'run drawer opens with steps');

go('#/backfills/new?asset=clean_support_tickets&from=2026-11-20&to=2026-11-25');
ok(/Partition runs/.test(d.querySelector('#bfPreview').textContent), 'backfill preview renders');
d.querySelector('#bfForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
w.TDF_APP.route();
ok(d.querySelector('#view').textContent.includes('bf-1043'), 'launching adds a new backfill');

d.querySelector('#searchBtn').click();
ok(!d.querySelector('#palette').classList.contains('hidden'), 'command palette opens');
const pi = d.querySelector('#paletteInput'); pi.value = 'revenue'; pi.dispatchEvent(new w.Event('input'));
ok(d.querySelector('#paletteList').textContent.includes('sem_revenue_daily'), 'palette finds an asset');

d.querySelector('#themeBtn').click(); ok(d.documentElement.classList.contains('dark'), 'dark mode toggles on');

if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('All checks passed.');
