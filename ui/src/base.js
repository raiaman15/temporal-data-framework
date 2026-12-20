class Base extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({ pk: null, navOpen: false, hov: null, sel: null, all: false }, this.init());
  }
  init() { return {}; }
  data() { return { title: "", tiles: [], card: { kind: "rows", rows: [] } }; }
  st(k) {
    const S = {
      ok: { tc: '#0C7A3C', tb: '#E5F5EC', td: '#12A150' },
      fail: { tc: '#B7383C', tb: '#FCE9E9', td: '#E5484D' },
      warn: { tc: '#8A5300', tb: '#FCF1DE', td: '#E0921A' },
      run: { tc: '#1450C9', tb: '#EAF1FE', td: '#1F63E8' },
      idle: { tc: 'var(--neutral-700, #3A475E)', tb: 'var(--color-divider, #EBEEF4)', td: 'var(--neutral-400, #9AA6BC)' },
    };
    return S[k];
  }
  seg(opts, cur, key) {
    return opts.map(([id, label]) => ({
      label,
      pressed: cur === id ? 'true' : 'false',
      bg: cur === id ? '#FFFFFF' : 'transparent',
      c: cur === id ? 'var(--ink-900, #071224)' : 'var(--neutral-700, #3A475E)',
      sh: cur === id ? '0 1px 2px rgba(11, 31, 59, 0.14)' : 'none',
      pick: () => this.setState({ [key]: id, pk: null, hov: null, sel: null, all: false }),
    }));
  }
  href(f) {
    return '#/' + f;
  }
  row(r, i) {
    return {
      name: String(r.name).replace(/\./g, '.\u200b'), meta: r.meta, ...this.st(r.k), status: r.status,
      showLead: !!r.lead, lead: r.lead || '',
      hasBar: r.bw != null, bo: r.bo || 0, bw: r.bw || 0, bc: r.bc || 'var(--blue-500, #1F63E8)',
      bt: i === 0 ? 'transparent' : 'var(--color-divider, #EBEEF4)',
      bg: this.state.hov === i ? 'var(--neutral-25, #FAFBFD)' : '#FFFFFF',
      enter: () => this.setState({ hov: i }), leave: () => this.setState({ hov: null }),
      open: () => this.setState({ pk: 'r' + i }),
      tip: r.tip || '',
      ts: r.ts || '', lvl: r.lvl || '', lc: ({ INFO: '#1450C9', WARN: '#8A5300', ERROR: '#B7383C' })[r.lvl] || 'var(--neutral-600, #51607B)', line: r.line || '', lbg: this.state.hov === i ? 'var(--neutral-50, #F4F6FA)' : (r.lvl === 'ERROR' ? '#FFF8F8' : '#FFFFFF'),
      cells: (r.cells || []).map((x) => Array.isArray(x) ? { t: x[0], al: x[1] || 'left', ff: x[2] ? 'JetBrains Mono, ui-monospace, monospace' : 'inherit' } : { t: x, al: 'left', ff: 'inherit' }),
      hasRoutes: !!r.routes, routesAria: 'Alerts for ' + r.name,
      routes: (r.routes || []).map((x) => { if (!x) return { has: false, label: '', pressed: 'false', aria: '', bd: '', bg: '', c: '', dot: '', track: '', knob: 2, flip: () => {} }; const [label, key, def] = x; const on = this.isOn(key, def); return { has: true, label, pressed: on ? 'true' : 'false', track: on ? 'var(--color-primary, #1F63E8)' : 'var(--neutral-300, #C7D0DE)', knob: on ? 16 : 2,
        aria: label + ' alert on failure for ' + r.name + (on ? ', on' : ', off'),
        bd: on ? 'var(--color-primary, #1F63E8)' : 'var(--color-border-strong, #C7D0DE)', bg: on ? 'var(--color-primary-tint, #EAF1FE)' : '#FFFFFF', c: on ? 'var(--blue-700, #103F9E)' : 'var(--neutral-600, #51607B)', dot: on ? 'var(--color-primary, #1F63E8)' : 'var(--neutral-300, #C7D0DE)',
        flip: () => this.setState({ [key]: !on }) }; }),
    };
  }
  v(key, def) {
    return this.state[key] === undefined ? def : this.state[key];
  }
  form(F) {
    const P = 'var(--color-primary, #1F63E8)', B = 'var(--color-border-strong, #C7D0DE)';
    const tones = { info: ['var(--color-primary-tint, #EAF1FE)', '#1450C9'], warn: ['#FCF1DE', '#8A5300'], fail: ['#FCE9E9', '#B7383C'], ok: ['#E5F5EC', '#0C7A3C'], idle: ['var(--neutral-50, #F4F6FA)', 'var(--neutral-700, #3A475E)'] };
    const set = (k, val) => this.setState({ [k]: val, ran: null });
    const box = (on) => ({ on: on ? 'true' : 'false', mark: on ? '\u2713' : '', bd: on ? P : B, bg: on ? P : '#FFFFFF', rbg: on ? 'var(--color-primary-tint, #EAF1FE)' : '#FFFFFF' });
    const field = (f) => {
      const t = f.t, val = t === 'switch' ? this.isOn(f.key, f.def) : this.v(f.key, f.def);
      const [nb, nc] = tones[f.tone || 'info'];
      const o = { span: f.wide || t === 'checks' || t === 'note' ? '1 / -1' : 'auto', label: f.label || '', hasLabel: !!f.label, help: f.help || '', hasHelp: !!f.help,
        isSelect: t === 'select', isText: t === 'text', isSeg: t === 'seg', isChecks: t === 'checks', isChips: t === 'chips', isStep: t === 'step', isSwitch: t === 'switch', isNote: t === 'note',
        val: t === 'switch' ? '' : String(val === undefined ? '' : val), ph: f.ph || '', ff: f.mono ? "'JetBrains Mono', ui-monospace, monospace" : 'inherit',
        change: (e) => this.setState({ [f.key]: e && e.target ? e.target.value : '', ran: null, ...(f.reset || {}) }), opts: [], unit: f.unit || '', note: f.note || '', nb, nc,
        dec: () => set(f.key, Math.max(f.min, val - (f.step || 1))), inc: () => set(f.key, Math.min(f.max, val + (f.step || 1))),
        sw: f.sw || '', swNote: val ? f.on || '' : f.off || '', pressed: val ? 'true' : 'false', track: val ? P : 'var(--neutral-300, #C7D0DE)', knob: val ? 16 : 2, flip: () => set(f.key, !val) };
      if (t === 'select') o.opts = f.opts.map(([v, tx]) => ({ v, t: tx }));
      if (t === 'seg') o.opts = f.opts.map(([v, tx]) => { const on = v === val; return { t: tx, on: on ? 'true' : 'false', bd: on ? P : 'var(--color-border, #DDE3EC)', bg: on ? 'var(--color-primary-tint, #EAF1FE)' : '#FFFFFF', c: on ? 'var(--blue-700, #103F9E)' : 'var(--color-text, #0B1F3B)', pick: () => set(f.key, v) }; });
      if (t === 'checks' || t === 'chips') o.opts = f.items.map((it, n) => { const on = this.isOn(it.key, it.def); const tg = it.tag ? this.st(it.tag[1]) : this.st('idle');
        return { t: it.t, sub: it.sub || '', tag: it.tag ? it.tag[0] : '', tc: tg.tc, tb: it.tag ? tg.tb : 'transparent', bt: n ? 'var(--color-divider, #EBEEF4)' : 'transparent', ...box(on), pick: () => set(it.key, !on) }; });
      return o;
    };
    const sections = F.sections.map((s, i) => ({ n: i + 1, title: s.title, sub: s.sub || '', bt: i ? 'var(--color-border, #DDE3EC)' : 'transparent', fields: s.fields.filter(Boolean).map(field) }));
    const ran = this.state.ran;
    const msg = ran ? F.done[ran] : F.msg;
    const [mb, mc] = msg ? tones[msg[1]] : tones.info;
    const steps = F.steps.map(([t, sub], n) => { const c = this.st(ran === 'go' ? 'ok' : 'idle'); return { n: ran === 'go' ? '\u2713' : n + 1, t, sub, cb: c.tb, cc: c.tc }; });
    return { sections, sumTitle: F.sumTitle, facts: F.facts.map(([k, v]) => ({ k, v })), prevLabel: F.prevLabel, preview: F.preview, stepsLabel: F.stepsLabel, steps,
      hasMsg: !!msg, msg: msg ? msg[0] : '', mb, mc, dryLabel: F.dryLabel, goLabel: F.goLabel, goBg: F.danger ? '#B7383C' : P,
      dry: () => this.setState({ ran: 'dry' }), go: () => this.setState({ ran: 'go' }) };
  }
  isOn(key, def) {
    return this.state[key] === undefined ? !!def : !!this.state[key];
  }
  chart(C) {
    const max = Math.max(...C.vals);
    const sel = this.state.sel ?? C.def;
    const bars = C.vals.map((v, i) => {
      const f = C.fails ? C.fails[i] : 0;
      return { h: Math.max(4, Math.round((v / max) * 100)), fh: f ? Math.max(8, Math.round((f / v) * 100)) : 0,
        fill: sel === i ? 'var(--ink-900, #071224)' : 'var(--blue-300, #7AA5F7)', on: sel === i ? 'true' : 'false', aria: C.read(i).slice(0, 2).join(': '),
        pick: () => this.setState({ sel: i }) };
    });
    const [rt, rv, k] = C.read(sel);
    const n = C.vals.length;
    return { bars, a0: C.axis[0], a1: C.axis[1], a2: C.axis[2], rt, rv, rdot: this.st(k).td,
      prev: () => this.setState({ sel: Math.max(0, sel - 1) }), next: () => this.setState({ sel: Math.min(n - 1, sel + 1) }) };
  }
  grid(G) {
    const F = { ok: '#12A150', run: '#1F63E8', fail: '#E5484D', warn: '#E0921A', idle: 'var(--color-border-strong, #C7D0DE)' };
    const sel = this.state.sel ?? G.def;
    const cells = [];
    for (let i = 0; i < G.n; i++) {
      const k = G.kind(i);
      cells.push({ fill: F[k], on: sel === i ? 'true' : 'false', aria: G.read(i).slice(0, 2).join(': '),
        ring: sel === i ? '0 0 0 2px #FFFFFF, 0 0 0 4px var(--ink-900, #071224)' : 'none', pick: () => this.setState({ sel: i }) });
    }
    const [rt, rv, k] = G.read(sel);
    return { cells, legend: G.legend.map(([label, kk]) => ({ label, c: F[kk] })), rt, rv, rdot: this.st(k).td,
      prev: () => this.setState({ sel: Math.max(0, sel - 1) }), next: () => this.setState({ sel: Math.min(G.n - 1, sel + 1) }) };
  }
  lanes(N) {
    const sel = this.state.sel ?? N.def;
    const par = N.parents[sel] || [];
    const kids = Object.keys(N.parents).filter((n) => N.parents[n].includes(sel));
    const cols = N.cols.map(([label, names]) => ({ label, nodes: names.map((name) => {
      const on = name === sel, linked = par.includes(name) || kids.includes(name);
      return { name, td: this.st(N.st[name]).td, on: on ? 'true' : 'false',
        bd: on ? 'var(--color-primary, #1F63E8)' : linked ? 'var(--blue-500, #1F63E8)' : 'var(--color-border, #DDE3EC)', bg: on ? 'var(--color-primary-tint, #EAF1FE)' : linked ? 'var(--blue-50, #EAF1FE)' : '#FFFFFF',
        pick: () => this.setState({ sel: name }) };
    }) }));
    const parts = [];
    if (par.length) parts.push('built from ' + par.join(', '));
    if (kids.length) parts.push('feeds ' + kids.join(', '));
    const link = N.links[sel];
    return { cols, rt: sel, rv: parts.join(' · '), rdot: this.st(N.st[sel]).td,
      hasLink: !!link, href: link ? this.href(link[0]) : '#', linkLabel: link ? link[1] : '' };
  }
  model() {
    // One shared, configurable model. Layers come from framework config; each source job lands RAW tables,
    // dbt mirrors them 1:1 into CLEAN, and semantic models join CLEAN tables.
    const layers = [
      { id: 'SRC', label: 'Source', db: null },
      { id: 'RAW', label: 'RAW', db: 'RAW', rule: 'Written by ingestion jobs, data as is' },
      { id: 'CLEAN', label: 'CLEAN', db: 'CLEAN', rule: 'Same schemas and tables as RAW, built by dbt' },
      { id: 'SEMANTIC', label: 'SEMANTIC', db: 'SEMANTIC', rule: 'Own schemas, joins and filters, built by dbt' },
    ];
    const S = [
      ['ingest_salesforce', 'SALESFORCE', 'Salesforce', ['ACCOUNT', 'OPPORTUNITY', 'USER'], 'Every hour', 'dlt Salesforce source', 'ok', 'Succeeded', true, '10:02', 'ingest-api'],
      ['ingest_clari', 'CLARI', 'Clari', ['FORECAST', 'OPPORTUNITY_HISTORY'], 'Every 4 hours', 'dlt REST source', 'ok', 'Succeeded', false, '08:00', 'ingest-api'],
      ['ingest_cxsmapi', 'CXSMAPI', 'CXSMAPI (internal)', ['SUBSCRIPTIONS', 'SUBSCRIPTION_CHILD', 'WORK_ORDER'], 'Every 2 hours', 'dlt REST source, paged', 'fail', 'Check failed', true, '10:18', 'ingest-api'],
      ['ingest_intercom', 'INTERCOM', 'Intercom', ['CONVERSATIONS', 'CONTACTS'], 'Every hour', 'dlt REST source', 'run', 'Retrying', true, '09:31', 'ingest-api'],
      ['ingest_toggl', 'TOGGL', 'Toggl', ['TIME_ENTRIES', 'PROJECTS'], 'Daily at 03:00', 'dlt REST source', 'ok', 'Succeeded', true, '03:06', 'ingest-api'],
      ['ingest_gainsight_px', 'GAINSIGHT_PX', 'Gainsight PX', ['EVENTS'], 'New files in S3', 'dlt filesystem source', 'warn', 'Late', true, '06:31', 'ingest-files'],
      ['ingest_cloud_api', 'CLOUD_API', 'Cloud API (internal)', ['APPLICATIONS', 'ENVIRONMENTS', 'ORGANIZATIONS'], 'Every hour at :15', 'dlt REST source, chunked', 'ok', 'Succeeded', true, '10:15', 'ingest-bulk'],
    ].map(([job, schema, name, tables, every, tool, k, status, autoDef, at, queue]) => ({ job, schema, name, tables, every, tool, k, status, autoDef, at, queue,
      auto: this.isOn('dbt_' + job, autoDef) }));
    const sem = [
      ['CUSTOMER.CUSTOMER_360', ['SALESFORCE', 'CXSMAPI', 'CLOUD_API', 'INTERCOM'], 'run', 'Building'],
      ['REVENUE.ARR_DAILY', ['CXSMAPI', 'SALESFORCE'], 'warn', 'Held back'],
      ['REVENUE.PIPELINE_FORECAST', ['SALESFORCE', 'CLARI'], 'ok', 'Up to date'],
      ['SERVICES.TIME_BY_PROJECT', ['TOGGL', 'CXSMAPI'], 'ok', 'Up to date'],
      ['PRODUCT.USAGE_DAILY', ['GAINSIGHT_PX', 'CLOUD_API'], 'warn', 'Late'],
    ].map(([name, from, k, status]) => ({ name, from, k, status }));
    return { layers, S, sem };
  }
  lineage(focus) {
    // Schema-level flow by default; focus = a RAW/CLEAN schema shows its tables.
    const M = this.model();
    const nodes = [], edges = [];
    const ck = (s) => (s.k === 'fail' ? 'warn' : s.k === 'run' ? 'idle' : s.k);
    M.S.forEach((s, i) => {
      nodes.push({ id: 'SRC.' + s.schema, label: s.name, sub: s.job, col: 0, row: i, k: s.k, link: ['Jobs', 'Open ' + s.job] });
      nodes.push({ id: 'RAW.' + s.schema, label: 'RAW.' + s.schema, sub: s.tables.length + (s.tables.length === 1 ? ' table · ' : ' tables · ') + s.at, col: 1, row: i, k: s.k });
      nodes.push({ id: 'CLEAN.' + s.schema, label: 'CLEAN.' + s.schema, sub: s.tables.length + (s.tables.length === 1 ? ' table · ' : ' tables · ') + (s.auto ? 'auto dbt' : 'dbt nightly'), col: 2, row: i, k: s.k === 'fail' ? 'fail' : ck(s) });
      edges.push(['SRC.' + s.schema, 'RAW.' + s.schema, false]);
      edges.push(['RAW.' + s.schema, 'CLEAN.' + s.schema, !s.auto]);
    });
    const off = (M.S.length - M.sem.length) / 2;
    M.sem.forEach((m, i) => {
      nodes.push({ id: 'SEMANTIC.' + m.name, label: m.name, sub: m.status, col: 3, row: i + off, k: m.k, link: m.name === 'CUSTOMER.CUSTOMER_360' ? ['AssetDetail', 'Open CUSTOMER_360'] : null });
      m.from.forEach((f) => edges.push(['CLEAN.' + f, 'SEMANTIC.' + m.name, false]));
    });
    return { cols: M.layers.map((l) => l.label), rows: M.S.length, nodes, edges, def: focus || 'SEMANTIC.CUSTOMER.CUSTOMER_360' };
  }
  flow(F) {
    const sel = this.state.sel && F.nodes.some((n) => n.id === this.state.sel) ? this.state.sel : F.def;
    const up = new Set(), down = new Set();
    const walk = (id, set, dir) => F.edges.forEach(([a, b]) => { const [from, to] = dir ? [a, b] : [b, a]; if (from === id && !set.has(to)) { set.add(to); walk(to, set, dir); } });
    walk(sel, up, false); walk(sel, down, true);
    const PITCH = 56, TOP = 34, NH = 44, NC = F.cols.length, W = (1000 - 60 * (NC - 1)) / NC;
    const X = F.cols.map((c, i) => i * (W + 60));
    const pos = {};
    F.nodes.forEach((n) => { pos[n.id] = { x: X[n.col], y: TOP + n.row * PITCH }; });
    const H = TOP + F.rows * PITCH;
    let dOn = '', dOff = '', dDash = '', dDashOn = '';
    F.edges.forEach(([a, b, dashed]) => {
      const p = pos[a], q = pos[b];
      const x1 = p.x + W, y1 = p.y + NH / 2, x2 = q.x, y2 = q.y + NH / 2, m = (x2 - x1) / 2;
      const d = 'M' + x1 + ' ' + y1 + ' C' + (x1 + m) + ' ' + y1 + ' ' + (x2 - m) + ' ' + y2 + ' ' + x2 + ' ' + y2 + ' ';
      const lit = (a === sel || up.has(a)) && (b === sel || up.has(b)) || (a === sel || down.has(a)) && (b === sel || down.has(b));
      if (dashed) { if (lit) dDashOn += d; else dDash += d; } else if (lit) dOn += d; else dOff += d;
    });
    const nodes = F.nodes.map((n) => {
      const on = n.id === sel, linked = up.has(n.id) || down.has(n.id);
      return { label: n.label, sub: n.sub, td: this.st(n.k).td, on: on ? 'true' : 'false',
        left: (X[n.col] / 10) + '%', w: (W / 10) + '%', top: pos[n.id].y, op: on || linked ? 1 : 0.72,
        bd: on ? 'var(--color-primary, #1F63E8)' : linked ? 'var(--blue-300, #7AA5F7)' : 'var(--color-border, #DDE3EC)',
        bg: on ? 'var(--color-primary-tint, #EAF1FE)' : '#FFFFFF', sh: on ? '0 4px 12px rgba(11, 31, 59, 0.10)' : '0 1px 2px rgba(11, 31, 59, 0.04)',
        pick: () => this.setState({ sel: n.id }) };
    });
    const node = F.nodes.find((n) => n.id === sel);
    const ups = F.edges.filter((e) => e[1] === sel).map((e) => e[0]);
    const downs = F.edges.filter((e) => e[0] === sel).map((e) => e[1]);
    const name = (id) => { const n = F.nodes.find((x) => x.id === id) || { label: id }; return n.full || n.label; };
    const parts = [];
    if (ups.length) parts.push('built from ' + ups.map(name).join(', '));
    if (downs.length) parts.push('feeds ' + downs.map(name).join(', '));
    if (F.edges.some((e) => e[2] && (e[0] === sel || e[1] === sel))) parts.push('auto dbt is off, CLEAN builds nightly');
    const link = node.link;
    return { h: H, vb: '0 0 1000 ' + H, nodes, dOn, dOff, dDash, dDashOn,
      heads: F.cols.map((label, i) => ({ label, left: (X[i] / 10) + '%', w: (W / 10) + '%' })),
      rt: node.full || node.label, rv: parts.join(' · '), rdot: this.st(node.k).td,
      hasLink: !!link, href: link ? this.href(link[0]) : '#', linkLabel: link ? link[1] : '' };
  }
  timeline(T) {
    if (!T) return { has: false, ticks: [], grid: [], lanes: [], nowX: '0%', nowT: '', h: '0px', status: '', note: '', tc: '', tb: '', td: '' };
    const m = (s) => { const [h, mi] = s.split(':').map(Number); return h * 60 + mi; };
    const a = m(T.from), b = m(T.to), pct = (s) => ((m(s) - a) / (b - a) * 100).toFixed(2) + '%';
    const C = { ok: '#12A150', fail: '#D9534F', run: '#1F63E8', idle: '#9AA4B8' };
    const ticks = T.ticks.map((t) => ({ t, x: pct(t) }));
    return { has: true, ticks, grid: ticks.map((k) => ({ x: k.x })), nowX: pct(T.now), nowT: T.now, h: (T.lanes.length * 26 + 18) + 'px', status: T.status, note: T.note, ...this.st(T.k),
      lanes: T.lanes.map((L) => ({ name: L.name, waiting: !L.segs.length, open: () => this.setState({ pk: 'r' + L.row }),
        segs: L.segs.map(([s, e, k, label, tip]) => ({ x: pct(s), w: 'calc(' + ((m(e === 'now' ? T.now : e) - m(s)) / (b - a) * 100).toFixed(2) + '% - 2px)', c: C[k], cls: k === 'run' ? 'tl-run' : '', label: label || '', tip: tip || '' })) })) };
  }
  panel(P) {
    const on = !!P;
    P = P || {};
    const tones = { info: ['var(--color-bg-subtle, #F4F6FA)', 'var(--neutral-700, #3A475E)'], warn: ['#FCF1DE', '#8A5300'], fail: ['#FCE9E9', '#B7383C'], ok: ['#E5F5EC', '#0C7A3C'] };
    const [nb, nc] = tones[P.tone || 'info'];
    const segs = (P.segs || []).map((g) => ({ legend: g.legend, opts: this.seg(g.opts, this.state[g.key] === undefined ? g.def : this.state[g.key], g.key).map((o, n) => ({ ...o, pick: () => this.setState({ [g.key]: g.opts[n][0] }) })) }));
    const tgl = P.toggles || (P.toggle ? [P.toggle] : []);
    return {
      open: on, close: () => this.setState({ pk: null }),
      title: P.title || '', sub: P.sub || '',
      hasStatus: !!P.status, ...this.st(P.k || 'idle'), status: P.status || '',
      hasNote: !!P.note, note: P.note || '', nb, nc,
      hasFacts: !!P.facts, facts: (P.facts || []).map(([k, v]) => ({ k, v })),
      hasSegs: segs.length > 0, segs,
      hasToggles: tgl.length > 0, hasTgTitle: !!P.tgTitle, tgTitle: P.tgTitle || '',
      toggles: tgl.map((tg) => { const on = this.isOn(tg.key, tg.def); return { label: tg.label, note: on ? tg.on || '' : tg.off || '', pressed: on ? 'true' : 'false',
        track: on ? 'var(--color-primary, #1F63E8)' : 'var(--neutral-300, #C7D0DE)', knob: on ? 18 : 2, flip: () => this.setState({ [tg.key]: !on }) }; }),
      hasSteps: !!P.steps, steps: (P.steps || []).map(([t, sub, k], n) => { const c = this.st(k); return { n: n + 1, t, sub, cb: c.tb, cc: c.tc }; }),
      hasItems: !!P.items, itemsTitle: P.itemsTitle || '',
      items: (P.items || []).map(([t, status, k, mono]) => ({ t, ...this.st(k), status, ff: mono ? 'JetBrains Mono, ui-monospace, monospace' : 'inherit' })),
      hasMore: !!P.more, moreLabel: P.more ? P.more[0] : '', moreNote: P.more ? P.more[2] || '' : '', moreAct: () => this.setState({ pk: P.more ? P.more[1] : null }),
      hasCode: !!P.code, codeLabel: P.codeLabel || '', code: P.code || '',
      hasReason: !!P.reason, reason: P.reason || '', pbg: P.danger ? '#B7383C' : 'var(--color-primary, #1F63E8)',
      hasExt2: !!P.ext2, ext2Label: P.ext2 ? P.ext2[0] : '', ext2Href: P.ext2 ? P.ext2[1] : '#', hasExt: !!P.ext, extLabel: P.ext ? P.ext[0] : '', extHref: P.ext ? "http://localhost:8080/namespaces/data-prod" + P.ext[1] : '#',
      hasLink: !!P.link, href: P.link ? this.href(P.link[0]) : '#', linkLabel: P.link ? P.link[1] : '',
      closeLabel: P.primary ? 'Cancel' : 'Close',
      hasPrimary: !!P.primary, primary: P.primary || '', primaryAct: () => this.setState({ pk: P.go || null }),
    };
  }
  renderVals() {
    if (this.runVals) return this.runVals();
    this.m = this.props.layout === 'mobile';
    const m = this.m;
    const D = this.data();
    const L = { mode: m ? 'is-m' : this.props.layout === 'desktop' ? 'is-d' : '' };
    const nl = {};
    for (const f of ["Main", "Runs", "RunDetail", "Alerts", "Jobs", "Assets", "AssetDetail", "Checks", "Governance", "Workers", "Utilities", "CredentialRotation", "Activity", "Settings"]) nl[f] = this.href(f);
    const no = this.state.navOpen;
    const nav = { open: no, exp: no ? 'true' : 'false', show: () => this.setState({ navOpen: true }), hide: () => this.setState({ navOpen: false }) };
    const hero = './img/' + this.constructor.hero + '.jpg';
    const h = { bi: "url('" + hero + "')", gate: "url('./img/gate.jpg')", title: String(D.title).replace(/\./g, '.\u200b'), sub: D.sub || '', hasSub: !!D.sub, hasCrumb: !!D.crumb, plain: !!D.crumb, banner: !D.crumb, crumb: D.crumb ? D.crumb[1] : '', crumbHref: D.crumb ? this.href(D.crumb[0]) : '#',
      hasAction: !!D.action, action: D.action ? D.action.label : '', act: () => this.setState({ pk: 'a' }) };
    const tiles = (D.tiles || []).map(([label, value, note, k]) => ({ label, value, note, ...this.st(k) }));
    const hasSeg = !!D.seg;
    const segs = hasSeg ? this.seg(D.seg.opts, this.state[D.seg.key], D.seg.key) : [];
    const c = D.card;
    const all = c.rows || [];
    const lim = c.total ? all.length : (c.limit || 6);
    const cut = all.length > lim && !this.state.all;
    const shown = cut ? all.slice(0, lim) : all;
    const card = { title: c.title, note: c.note, hasHead: !!(c.title || c.note), isRows: c.kind === 'rows' && !c.cols, isTable: c.kind === 'rows' && !!c.cols, heads: (c.cols || []).map(([h, al]) => ({ t: h, al: al || 'left' })), isChart: c.kind === 'chart', isGrid: c.kind === 'grid', isLanes: c.kind === 'lanes', isFlow: c.kind === 'flow', isForm: c.kind === 'form', isLog: c.kind === 'log', logHead: c.logHead || '',
      rows: shown.map((r, i) => this.row(r, i)), hasMore: cut,
      hasTools: !!c.tools, search: c.tools ? c.tools.search : '', filters: c.tools ? (c.tools.filters || []).map(([k, v]) => ({ k: k + ':', v })) : [],
      hasBulk: !!(c.tools && c.tools.bulk), bulkLabel: c.tools && c.tools.bulk ? c.tools.bulk.label : '', bulk: () => this.setState({ pk: 'b' }),
      hasPager: !!c.total, pager: c.total ? (all.length ? '1 to ' + all.length + ' of ' + c.total.toLocaleString('en-US') : 'None found') + (c.pagerNote ? ' · ' + c.pagerNote : '') : '', moreLabel: 'Show all ' + all.length, more: () => this.setState({ all: true }) };
    const nop = () => {};
    const chart = c.kind === 'chart' ? this.chart(c.chart) : { bars: [], a0: '', a1: '', a2: '', rt: '', rv: '', rdot: '', prev: nop, next: nop };
    const grid = c.kind === 'grid' ? this.grid(c.grid) : { cells: [], legend: [], rt: '', rv: '', rdot: '', prev: nop, next: nop };
    const lanes = c.kind === 'lanes' ? this.lanes(c.lanes) : { cols: [], rt: '', rv: '', rdot: '', hasLink: false, href: '#', linkLabel: '' };
    const flow = c.kind === 'flow' ? this.flow(c.flow) : { h: 0, vb: '0 0 1000 1', nodes: [], heads: [], dOn: '', dOff: '', dDash: '', dDashOn: '', rt: '', rv: '', rdot: '', hasLink: false, href: '#', linkLabel: '' };
    const form = c.kind === 'form' ? this.form(c.form) : { sections: [], facts: [], steps: [], sumTitle: '', prevLabel: '', preview: '', stepsLabel: '', hasMsg: false, msg: '', mb: '', mc: '', dryLabel: '', goLabel: '', goBg: '', dry: nop, go: nop };
    const pk = this.state.pk;
    let P = null;
    if (pk && D.panels && D.panels[pk]) P = D.panels[pk];
    else if (pk === 'a' && D.action) P = D.action.p;
    else if (pk === 'b' && c.tools && c.tools.bulk) P = c.tools.bulk.p;
    else if (pk && pk[0] === 'r' && (card.isRows || card.isTable || card.isLog)) { const r = shown[+pk.slice(1)]; P = r ? r.p : null; }
    return { L, nl, nav, h, tl: this.timeline(D.timeline), tiles, hasTiles: tiles.length > 0, hasSeg, segs, card, chart, grid, lanes, flow, form, p: this.panel(P) };
  }
}
