// Imports the latest design (design/canvas/*.dc.html) into ui/src.
// Writes: src/base.js (shared logic), src/screens/*.js (one class per screen, sample data),
// src/templates/*.html (page, run detail, side nav, top bar) and src/app.css.
// Run it after the design changes: `npm run import`. It is plain text slicing, no design tool needed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const canvas = path.join(root, '..', 'design', 'canvas');
const src = path.join(root, 'src');
const read = (f) => readFileSync(path.join(canvas, f + '.dc.html'), 'utf8');
const out = (rel, text) => { mkdirSync(path.dirname(path.join(src, rel)), { recursive: true }); writeFileSync(path.join(src, rel), text); };

// screen name, nav key, hero image
const SCREENS = [
  ['Main', 'overview', 'overview'], ['Runs', 'runs', 'runs'], ['RunDetail', 'runs', 'runs'], ['Alerts', 'alerts', 'alerts'],
  ['Jobs', 'jobs', 'jobs'], ['Assets', 'assets', 'assets'], ['AssetDetail', 'assets', 'assets'], ['Checks', 'checks', 'quality'],
  ['Governance', 'governance', 'governance'], ['Workers', 'workers', 'workers'], ['Utilities', 'internal', 'credentials'],
  ['CredentialRotation', 'internal', 'credentials'], ['Activity', 'activity', 'activity'], ['Settings', 'settings', 'schedules'],
];

const parts = (t) => {
  t = t.replace(/data:image\/jpeg;base64,[A-Za-z0-9+\/=]+/g, "IMG");
  const a = t.indexOf('<x-dc>') + 6, b = t.indexOf('</x-dc>');
  let tpl = t.slice(a, b);
  const css = (tpl.match(/<helmet>[\s\S]*?<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  tpl = tpl.replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  tpl = tpl.replace(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/g, 'IMG');
  const s = t.indexOf('data-dc-script'); const js = t.slice(t.indexOf("'>", s) + 2, t.indexOf('</script>', s));
  return { tpl: tpl.trim() + '\n', css, js };
};

// Shared template and styles come from Main; Run detail has its own page template.
const main = parts(read('Main'));
out('templates/page.html', main.tpl.replace(/active="\w+"/, 'active="{{ navKey }}"'));
out('app.css', main.css.trim() + '\n');
out('templates/rundetail.html', parts(read('RunDetail')).tpl.replace(/active="\w+"/, 'active="{{ navKey }}"'));
out('templates/sidenav.html', parts(read('SideNav')).tpl.replace(/href="(\w+)\.dc\.html"/g, 'href="#/$1"'));
out('templates/topbar.html', parts(read('TopBar')).tpl);
out('nav.js', 'class SideNav extends DCLogic {' + parts(read('SideNav')).js.replace(/^[\s\S]*?class Component extends DCLogic \{/, '').replace(/\}\s*$/, '') + '}\n');

// Shared class: everything outside the per-screen block (init and data up to st(k)).
const cls = (js) => js.slice(js.indexOf('class Component extends DCLogic {') + 'class Component extends DCLogic {'.length, js.lastIndexOf('}'));
const split = (body) => { const a = body.indexOf('  init() {'), b = body.indexOf('  st(k) {'); if (a < 0 || b < 0) throw new Error('split'); return [body.slice(0, a), body.slice(a, b), body.slice(b)]; };
const [head, , tail] = split(cls(main.js));
let base = head + '  init() { return {}; }\n  data() { return { title: "", tiles: [], card: { kind: "rows", rows: [] } }; }\n' + tail;
const swap = (from, to) => { if (!base.includes(from)) throw new Error('missing: ' + from); base = base.replace(from, () => to); };
swap("return (this.m ? 'Mobile' + f : f) + '.dc.html';", "return '#/' + f;");
base = base.replace(/const hero = '[^']*';/, "const hero = './img/' + this.constructor.hero + '.jpg';");
base = base.replace(/url\(IMG\)/g, "url('./img/gate.jpg')");
out('base.js', 'class Base extends DCLogic {' + base.replace(/^\n+/, '\n') + '}\n');

// One class per screen. Sample data lives here until the screens read from the API.
for (const [name, nav, hero] of SCREENS) {
  const body = split(cls(parts(read(name)).js))[1].replace(/\.dc\.html/g, '').replace(/url\(IMG\)/g, "url('./img/gate.jpg')");
  out(`screens/${name}.js`, `class ${name} extends Base {\n${body.replace(/^\n+/, '')}}\n${name}.nav = '${nav}';\n${name}.hero = '${hero}';\n`);
}
// Design tokens: fonts first (an @import must lead), then colours, type, spacing, radius, shadow, motion.
const tok = ['fonts', 'colors', 'typography', 'spacing', 'radius', 'shadow', 'motion'];
out('tokens.css', tok.map((n) => readFileSync(path.join(canvas, 'ds', 'brand', 'tokens', n + '.css'), 'utf8')).join('\n'));
console.log('imported', SCREENS.length, 'screens');
