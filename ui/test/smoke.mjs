// Loads dist/index.html in jsdom, opens every screen and clicks through its controls.
// Fails on script errors, unresolved {{ }} bindings, "undefined" or "NaN" in the page text.
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');
const html = readFileSync(file, 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push(String(e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
vc.on('error', (e) => errors.push(String(e)));
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost/', virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) { w.scrollTo = () => {}; } });
const { window } = dom;
const { document } = window;
const tick = () => new Promise((r) => window.setTimeout(r, 0));
const names = Object.keys(window.TDF.SCREENS);
const bad = /\{\{|undefined|NaN|\[object/;
let clicks = 0, failed = 0;
const check = (where) => {
  const t = document.getElementById('app').textContent;
  const m = bad.exec(t);
  if (m) { failed++; console.log('FAIL', where, 'found', JSON.stringify(t.slice(Math.max(0, m.index - 40), m.index + 40))); }
};

for (const name of names) {
  window.location.hash = '#/' + name;
  await tick();
  const main = document.querySelector('main');
  if (!main) { failed++; console.log('FAIL', name, 'no <main>'); continue; }
  check(name);
  // Click every button in the page once, re-reading the DOM after each click (the page re-renders).
  const count = document.querySelectorAll('main button, main [role=button]').length;
  for (let i = 0; i < count; i++) {
    const btns = document.querySelectorAll('main button, main [role=button]');
    const b = btns[i];
    if (!b) break;
    b.click(); clicks++;
    await tick();
    check(name + ' after click ' + i + ' (' + (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 30) + ')');
    const close = document.querySelector('[aria-label="Close panel"], [aria-label="Close"]');
    if (window.location.hash !== '#/' + name) { window.location.hash = '#/' + name; await tick(); }
  }
}
window.close();
if (errors.length) { console.log('Script errors:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
if (failed) { console.log(failed + ' checks failed'); process.exit(1); }
console.log('ok:', names.length, 'screens,', clicks, 'clicks');
