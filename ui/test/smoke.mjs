// Loads dist/index.html in jsdom, opens every screen in every state and clicks through its controls.
// Fails on script errors, "undefined" / "NaN" / "[object" in the page text, and on the key flows below.
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push(String(e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
vc.on('error', (e) => errors.push(String(e)));
const dom = new JSDOM(readFileSync(file, 'utf8'), { runScripts: 'dangerously', url: 'http://localhost/', virtualConsole: vc, pretendToBeVisual: true,
  beforeParse(w) { w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {}; w.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); } });
const { window } = dom, { document } = window, BX = window.BX;
const tick = (ms = 0) => new Promise((r) => window.setTimeout(r, ms));
const go = async (h) => { window.location.hash = h; await tick(); };
const bad = /\{\{|undefined|NaN|\[object|null\b/;
let clicks = 0, failed = 0;
const fail = (m) => { failed++; console.log('FAIL', m); };
const check = (where) => {
  const t = document.getElementById('app').textContent, m = bad.exec(t);
  if (m) fail(where + ' found ' + JSON.stringify(t.slice(Math.max(0, m.index - 40), m.index + 40)));
};
const expect = (cond, msg) => { if (!cond) fail(msg); };
const text = () => document.getElementById('app').textContent;

const routes = BX.NAV.flatMap(([, it]) => it.map((i) => i[0])).concat(['run', 'asset', 'cred', 'timeline']);
for (const r of routes) {
  for (const st of ['', '?state=loading', '?state=error', '?state=empty']) {
    await go('#' + r + st);
    if (!document.querySelector('.main')) { fail(r + st + ' no .main'); continue; }
    check(r + st);
  }
  await go('#' + r);
  // Click every button once. The page re-renders, so re-read the DOM each time. Dialogs are confirmed or cancelled.
  const count = document.querySelectorAll('.main button, .main [role=button], .drawer button').length;
  for (let i = 0; i < count; i++) {
    const b = document.querySelectorAll('.main button, .main [role=button], .drawer button')[i];
    if (!b) break;
    if (b.click) b.click(); else b.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); clicks++; await tick();
    const m = document.querySelector('.modal');
    if (m) { check(r + ' dialog'); (i % 2 ? m.querySelector('[type=submit]') : m.querySelector('[data-no]')).click(); await tick(); }
    check(r + ' after click ' + i + ' (' + (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 30) + ')');
    if (window.location.hash.replace(/\?.*/, '') !== '#' + r) await go('#' + r);
  }
  document.querySelectorAll('.modal-scrim').forEach((x) => x.remove());
}

/* flows */
for (const k of Object.keys(BX.listState)) delete BX.listState[k];
BX.S.over.att.clear(); Object.keys(BX.S.over.jobs).forEach((k) => delete BX.S.over.jobs[k]); Object.keys(BX.S.over.alerts).forEach((k) => delete BX.S.over.alerts[k]);
await go('#jobs');
expect(/1 to 10 of 132/.test(text()), 'jobs pager shows 1 to 10 of 132');
document.querySelector('[data-pg="1"]').click(); await tick();
expect(/11 to 20 of 132/.test(text()), 'next page moves to 11 to 20');
document.querySelector('[data-size]').value = '50'; document.querySelector('[data-size]').dispatchEvent(new window.Event('change')); await tick();
expect(/1 to 50 of 132/.test(text()), 'page size 50');
const q = document.getElementById('lq'); q.value = 'zzzz'; q.dispatchEvent(new window.Event('input')); await tick();
expect(/Nothing matches/.test(text()), 'jobs search with no hits shows the empty state');
document.querySelector('[data-clearf]').click(); await tick();
expect(/1 to 50 of 132/.test(text()), 'clear filters restores the list');
document.querySelector('.row[data-id="ingest_salesforce"]').click(); await tick();
expect(document.querySelector('.drawer h3').textContent === 'ingest_salesforce', 'row opens drawer');
[...document.querySelectorAll('.drawer .btn')].find((b) => /Pause/.test(b.textContent)).click(); await tick();
expect(/Paused/.test(document.getElementById('toast').textContent), 'pause shows a toast');
expect(/Resume/.test(document.querySelector('.drawer').textContent), 'paused job now offers Resume');
// bulk: select two, pause asks first
await go('#jobs');
const check1 = async (i) => { const c = document.querySelectorAll('[data-chk]')[i]; c.checked = true; c.dispatchEvent(new window.Event('change', { bubbles: true })); await tick(); };
await check1(0); await check1(1);
[...document.querySelectorAll('.bulk .btn')].find((b) => /Pause/.test(b.textContent)).click(); await tick();
expect(document.querySelector('.modal li'), 'bulk pause lists the jobs in a dialog');
document.querySelector('.modal [data-no]').click(); await tick();
// search
await go('#overview');
const gq = document.getElementById('gq'); gq.value = 'gainsight'; gq.dispatchEvent(new window.Event('input')); await tick();
expect(document.querySelectorAll('.res').length >= 3, 'global search finds gainsight');
gq.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await tick();
expect(document.querySelector('.drawer'), 'search result opens its drawer');
// theme
document.querySelector('[data-tt]').click(); await tick();
expect(['dark', 'light'].includes(document.documentElement.dataset.theme), 'theme toggles');
// alerts acknowledge
await go('#alerts');
document.querySelector('.row[data-id="a0"]').click(); await tick();
[...document.querySelectorAll('.drawer .btn')].find((b) => /Acknowledge/.test(b.textContent)).click(); await tick();
expect(/Acknowledged/.test(document.querySelector('.drawer').textContent), 'alert acknowledged');
// overview approve
await go('#overview');
const before = document.querySelectorAll('.row[data-i]').length;
[...document.querySelectorAll('.row[data-i] .btn')].find((b) => /Approve/.test(b.textContent)).click(); await tick();
expect(document.querySelectorAll('.row[data-i]').length === before - 1, 'approve removes the item');
// credential rotation runs to the end
await go('#cred');
const rot = document.querySelector('[data-ct=rotate]'); if (rot) { rot.click(); await tick(); }
const again = document.querySelector('[data-again]'); if (again) { again.click(); await tick(); }
[...document.querySelectorAll('[data-go]')].find((b) => b.dataset.go === 'dry').click(); await tick(5200);
expect(/Dry run finished/.test(text()), 'dry run reaches the end');
// automation: tabs switch, sensor opens a drawer
await go('#automation');
document.querySelector('[data-tab=sen]').click(); await tick();
document.querySelector('.row[data-id="gainsight_px_new_files"]').click(); await tick();
expect(/Must arrive by/.test(document.querySelector('.drawer').textContent), 'sensor drawer shows the arrival deadline');
// approvals: approve removes the row
await go('#approvals');
const nApr = document.querySelectorAll('.row[data-id]').length;
document.querySelector('.row[data-id="a1"]').click(); await tick();
[...document.querySelectorAll('.drawer .btn')].find((b) => /^Approve$/.test(b.textContent.trim())).click(); await tick();
expect(document.querySelectorAll('.row[data-id]').length === nApr - 1, 'approving removes the row');
// lineage: selecting an asset dims the rest and shows counts
await go('#lineage');
document.querySelector('[data-n="m:REVENUE.ARR_DAILY"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await tick();
expect(/3 upstream|upstream/.test(text()) && document.querySelectorAll('.nd.dim').length > 5, 'lineage selection dims unrelated assets');
// unknown route
await go('#nope');
expect(/Nothing here/.test(text()), 'unknown route shows a not-found state');

window.close();
if (errors.length) { console.log('Script errors:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
if (failed) { console.log(failed + ' checks failed'); process.exit(1); }
console.log('ok:', routes.length, 'screens x 4 states,', clicks, 'clicks, flows passed');
