// Small runtime for the screen templates: {{ path }} bindings, <sc-if>, <sc-for>, <dc-import>,
// on... handlers, and a DOM patcher so a state change keeps focus, scroll and animations.
const SVG = 'http://www.w3.org/2000/svg';

class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; this.onChange = null; }
  setState(patch) {
    let changed = false;
    for (const k of Object.keys(patch)) if (this.state[k] !== patch[k]) { this.state[k] = patch[k]; changed = true; }
    if (changed && this.onChange) this.onChange();
  }
}

// Templates use <sc-if> and <sc-for>; HTML parsers drop unknown tags inside <select> and tables,
// so they are rewritten to <template> elements, which every parser keeps in place.
function compile(html) {
  const t = document.createElement('template');
  t.innerHTML = html
    .replace(/<sc-if\s+value="\{\{\s*([\w.]+)\s*\}\}"[^>]*>/g, '<template data-sc="if" data-v="$1">')
    .replace(/<sc-for\s+list="\{\{\s*([\w.]+)\s*\}\}"\s+as="(\w+)"[^>]*>/g, '<template data-sc="for" data-v="$1" data-as="$2">')
    .replace(/<\/sc-(if|for)>/g, '</template>');
  return t.content;
}

const get = (path, scope) => { let v = scope; for (const p of path.split('.')) { if (v == null) return undefined; v = v[p]; } return v; };
const text = (s, scope) => s.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => { const v = get(p, scope); return v == null ? '' : String(v); });
const exact = (s) => { const m = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(s); return m ? m[1] : null; };

// Build real DOM from a compiled template for one set of values.
function build(node, scope, out, imports) {
  if (node.nodeType === 3) { out.push(document.createTextNode(text(node.data, scope))); return; }
  if (node.nodeType !== 1) return;
  const tag = node.localName;
  if (tag === 'template' && node.dataset.sc) {
    const kids = node.content.childNodes;
    if (node.dataset.sc === 'if') {
      if (get(node.dataset.v, scope)) kids.forEach((c) => build(c, scope, out, imports));
    } else {
      for (const item of get(node.dataset.v, scope) || []) {
        const s = Object.create(scope); s[node.dataset.as] = item;
        kids.forEach((c) => build(c, s, out, imports));
      }
    }
    return;
  }
  if (tag === 'dc-import') {
    const props = {};
    for (const a of node.attributes) if (!a.name.startsWith('hint')) props[a.name] = text(a.value, scope);
    out.push(...imports[node.getAttribute('name')](props));
    return;
  }
  const el = node.namespaceURI === SVG ? document.createElementNS(SVG, node.localName) : document.createElement(tag);
  for (const a of node.attributes) {
    const m = /^on([A-Z][A-Za-z]*)$/.exec(a.name);
    if (m) { const fn = get(exact(a.value) || '', scope); if (typeof fn === 'function') (el.__on = el.__on || {})[m[1].toLowerCase()] = fn; continue; }
    if (a.name.startsWith('hint-')) continue;
    el.setAttribute(a.name, text(a.value, scope));
  }
  const kids = [];
  node.childNodes.forEach((c) => build(c, scope, kids, imports));
  kids.forEach((k) => el.appendChild(k));
  if (tag === 'select' && el.hasAttribute('value')) el.__value = el.getAttribute('value');
  listen(el);
  return out.push(el);
}

function listen(el) {
  if (!el.__on) return;
  el.__lis = el.__lis || {};
  for (const ev of Object.keys(el.__on)) {
    if (el.__lis[ev]) continue;
    el.__lis[ev] = true;
    el.addEventListener(ev, (e) => { const fn = el.__on && el.__on[ev]; if (fn) fn(e); });
  }
}

// Patch live children to match fresh ones, reusing elements where the tag matches.
function morph(live, fresh) {
  const want = Array.from(fresh.childNodes);
  want.forEach((f, i) => {
    const l = live.childNodes[i];
    if (!l) { live.appendChild(f); return; }
    if (l.nodeType === f.nodeType && l.nodeName === f.nodeName && (l.nodeType === 3 || l.nodeType === 1)) {
      if (l.nodeType === 3) { if (l.data !== f.data) l.data = f.data; return; }
      for (const a of Array.from(l.attributes)) if (!f.hasAttribute(a.name)) l.removeAttribute(a.name);
      for (const a of Array.from(f.attributes)) if (l.getAttribute(a.name) !== a.value) l.setAttribute(a.name, a.value);
      l.__on = f.__on; listen(l);
      morph(l, f);
      if (f.__value !== undefined && l.value !== f.__value) l.value = f.__value;
    } else live.replaceChild(f, l);
  });
  while (live.childNodes.length > want.length) live.removeChild(live.lastChild);
}

class View {
  constructor(root, templates, imports) { this.root = root; this.tpl = templates; this.imports = imports; }
  show(comp, templateName) {
    if (this.comp) this.comp.onChange = null;
    this.comp = comp; this.name = templateName; this.root.textContent = '';
    comp.onChange = () => { if (!this.pending) { this.pending = true; queueMicrotask(() => { this.pending = false; this.paint(); }); } };
    this.paint();
  }
  paint() {
    const comp = this.comp;
    const scope = Object.assign({ navKey: comp.constructor.nav }, comp.renderVals());
    const out = [];
    this.tpl[this.name].childNodes.forEach((c) => build(c, scope, out, this.imports));
    const frag = document.createElement('div');
    out.forEach((n) => frag.appendChild(n));
    morph(this.root, frag);
  }
}

if (typeof window !== 'undefined') Object.assign(window, { DCLogic, compile, View, build });
