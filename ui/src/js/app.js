/* Design B (interface-design): "Dispatch Board". Ledger rows, run strips, one dispatch diagram, drawer detail. */
(() => {
  const D = window.DF, I = window.ICON;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lamp = (k, t, q) => `<span class="lamp ${q ? 'q' : ''}" data-k="${k}">${esc(t)}</span>`;
  const NAV = [
    ['Monitor', [['overview', 'Overview', 'overview'], ['runs', 'Runs', 'runs'], ['approvals', 'Approvals', 'check', 4], ['alerts', 'Alerts', 'alerts', 3]]],
    ['Data', [['jobs', 'Jobs', 'jobs', D.jobs.length], ['automation', 'Automation', 'clock'], ['sources', 'Sources', 'assets'], ['assets', 'Assets', 'assets'], ['lineage', 'Lineage', 'assets'], ['quality', 'Quality', 'quality'], ['governance', 'Governance', 'governance']]],
    ['Operate', [['workers', 'Workers', 'workers'], ['dlq', 'Dead-letter queue', 'alerts'], ['utilities', 'Utilities', 'utilities']]],
    ['Admin', [['activity', 'Activity', 'activity'], ['setup', 'Settings', 'settings']]],
  ];
  const narrow = matchMedia('(max-width: 900px)').matches;
  const STATES = ['loading', 'error', 'empty'];
  const PARENT = { run: 'runs', timeline: 'runs', asset: 'assets', cred: 'utilities' };
  const S = { route: 'overview', sel: { overview: null, jobs: narrow ? null : 'ingest_cxsmapi', run: narrow ? null : 'copy_into_snowflake', asset: null }, filter: 'all', q: '', state: '', subject: '', navOpen: false, searching: false };

  // Last 24 outcomes per job, deterministic, ending in the job's current state.
  const strip = (j) => {
    let h = 2166136261; for (const c of j.name) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = [];
    for (let i = 0; i < 24; i++) { const r = rnd(); out.push(j.kind === 'Operations' && i % 3 ? 'none' : r < (j.k === 'fail' ? .14 : .03) ? 'fail' : r < (j.k === 'warn' ? .12 : .06) ? 'warn' : 'ok'); }
    if (j.name === 'ingest_toggl' || j.name === 'apply_retention') return out.map((_, i) => i === 23 ? 'ok' : 'none');
    const last = { fail: 'fail', warn: 'warn', run: 'run', idle: 'idle', ok: 'ok' }[j.k];
    out[23] = last; if (j.k === 'fail') out[22] = 'fail'; if (j.k === 'idle') { out[21] = out[22] = 'fail'; }
    return out;
  };
  const stripHtml = (a) => `<span class="strip" role="img" aria-label="Last 24 runs">${a.map((k) => `<i data-k="${k}"></i>`).join('')}</span>`;

  const shell = (crumb, inner, drawer = '') => `
  <div class="shell ${drawer ? 'docked' : ''} ${S.navOpen ? 'nav-open' : ''} ${S.searching ? 'searching' : ''}">
    <aside class="side" aria-label="Main"><div class="brand"><i></i>Data Framework</div>
      <nav>${NAV.map(([g, it]) => `<h6>${g}</h6>` + it.map(([r, l, ic, c]) => `<a href="#${r}" class="${PARENT[S.route] === r || S.route === r ? 'on' : ''}" ${PARENT[S.route] === r || S.route === r ? 'aria-current="page"' : ''}>${I(ic, 16)}${l}${c ? `<span class="c">${c}</span>` : ''}</a>`).join('')).join('')}</nav>
      <div class="foot"><div>${lamp('ok', D.env.name, true)} <span class="mono" style="color:var(--pencil);font-size:11px;margin-left:6px">Temporal ${D.env.temporal}</span></div><div>${D.env.user} · ${D.env.team}</div></div></aside>
    <div class="main"><div class="bar"><button class="ibtn menu" data-nav aria-label="Menu">${I('menu', 18)}</button><div class="crumb">${crumb}</div>${BX.searchHtml()}<button class="ibtn sbtn" data-search aria-label="Search">${I('search', 18)}</button><a class="ext" href="#" onclick="return false">Temporal UI ${I('external', 13)}</a><button class="ibtn" data-tt aria-label="Switch to ${BX.theme() === 'dark' ? 'light' : 'dark'} theme" title="${BX.theme() === 'dark' ? 'Light' : 'Dark'} theme">${I(BX.theme() === 'dark' ? 'sun' : 'moon', 16)}</button></div>${inner}</div>
    ${drawer}
  </div>`;
  const drawer = (title, sub, k, status, body, acts, id = '') => `<div class="sheet-scrim" data-close></div><aside class="drawer" aria-label="Details" data-id="${esc(id)}"><button class="x" data-close aria-label="Close">${I('x', 16)}</button><div><h3>${esc(title)}</h3><div class="sub">${esc(sub)}</div><div style="margin-top:8px">${lamp(k, status)}</div></div>${body}<div class="acts">${acts}</div></aside>`;
  const kv = (rows) => `<dl class="kv">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  const colour = { ok: 'lamp-go', run: 'lamp-run', fail: 'lamp-stop', warn: 'lamp-hold', wait: 'lamp-hold', idle: 'lamp-idle' };

  /* ---------- Overview ---------- */
  function overview() {
    const s = D.stats, items = D.attention.map((x, i) => ({ ...x, i })).filter((x) => !S.over.att.has(String(x.i)));
    const a = S.sel.overview !== null ? items.find((x) => x.i === S.sel.overview) : null, max = Math.max(...D.hourly.map((h) => h[0] + h[1]));
    const inner = `
    <div class="head"><div><h1>${items.length ? items.length + (items.length === 1 ? ' thing needs you.' : ' things need you.') : 'Nothing needs you.'}</h1>
      <p class="runin"><span><b>${s.jobs}</b> jobs</span><span><b>${s.assets.toLocaleString()}</b> assets</span><span><b>${s.runs24h.toLocaleString()}</b> runs in 24 h, <b>${s.failed24h}</b> failed</span><span><b>${s.credits}</b> credits today (avg ${s.creditsAvg})</span><span>${D.env.date} ${D.env.now} UTC</span></p></div></div>
    <section class="blk"><h2>Needs attention <small>newest first</small></h2>
      ${items.map((x) => `<div class="row ${S.sel.overview === x.i ? 'sel' : ''}" data-i="${x.i}" style="grid-template-columns:132px minmax(0,1.1fr) minmax(0,1.4fr) 150px">
        ${lamp(x.k, x.status)}<span class="nm">${esc(x.title)}</span><span class="meta">${esc(x.meta)}</span><span class="go">${x.k === 'wait' ? '<button class="btn sm pri">Approve</button>' : '<button class="btn sm">Snooze</button>'}<a class="btn sm" href="#${x.go}">Open</a></span></div>`).join('') ||
      '<div class="state"><h3>All clear</h3><p>No failed runs, late assets or approvals waiting. New problems show up here first.</p></div>'}</section>
    <section class="blk"><h2>Last 24 hours <small>one cell per hour, darker means more runs · red mark means failures</small></h2>
      <div class="hours" role="img" aria-label="Runs per hour">${D.hourly.map(([o, f], i) => `<div class="${f ? 'f' : ''}" title="${o + f} runs, ${f} failed" style="opacity:${(0.25 + 0.75 * (o + f) / max).toFixed(2)}"></div>`).join('')}</div>
      <div class="hours-ax"><span>12:00</span><span>18:00</span><span>00:00</span><span>06:00</span><span>11:00</span></div></section>
    <section class="blk"><h2>Running now <small>${D.jobs.filter((j) => j.k === 'run').length}</small></h2>
      ${D.jobs.filter((j) => j.k === 'run').map((j) => `<div class="row" onclick="location.hash='run'" style="grid-template-columns:132px minmax(0,1fr) 220px 120px">${lamp('run', j.status)}<span class="nm">${j.name}</span><span>${stripHtml(strip(j))}</span><span class="meta r pn">started ${j.last}</span></div>`).join('')}</section>`;
    const dr = a ? drawer(a.title, a.meta, a.k, a.status, `<p class="say" style="--c:var(--${colour[a.k]})">${esc(a.meta)}</p>`, `${a.k === 'wait' ? '<button class="btn pri">Approve</button>' : ''}<a class="btn ${a.k === 'wait' ? '' : 'pri'}" href="#${a.go}">Open</a><button class="btn">Snooze</button>`, a.i) : '';
    return shell('Overview', inner, dr);
  }

  /* ---------- Run ---------- */
  function run() {
    S.subject = D.run.job + ' run ' + D.run.id;
    const r = D.run, W = r.axis.min, pct = (m) => (m / W * 100).toFixed(2) + '%', sel = r.steps.find((s) => s.name === S.sel.run);
    const lanes = r.steps.map((s) => {
      const hook = s.type === 'Hook';
      return `<div class="lane ${hook ? 'hook' : ''} ${sel && sel.name === s.name ? 'sel' : ''}" data-s="${s.name}"><span class="nm">${hook ? '' : lamp(s.k, '', true).replace('>' + '<', '><')}${s.name}<small>${s.type}</small></span>
        <div class="track">${s.seg.map(([a, b, k, l]) => `<span class="att" data-k="${k}" style="left:${pct(a)};width:${pct(b - a)}">${l || ''}</span>`).join('')}</div>
        <span class="out">${hook ? s.status : (s.dur === '—' ? s.status : s.dur + (s.tries !== '1' ? ' · ' + s.tries : ''))}</span></div>`;
    }).join('');
    const events = [['11:02:00', 'WorkflowStarted', 'ingest_intercom, code v42'], ['11:05:41', 'ActivityScheduled', 'copy_into_snowflake'], ['11:09:41', 'ActivityTimedOut', 'try 1, Snowflake statement timeout'], ['11:10:11', 'ActivityRetried', 'try 2 after 30 s backoff'], ['11:14:11', 'ActivityTimedOut', 'try 2, Snowflake statement timeout'], ['11:15:00', 'ActivityStarted', 'try 3, warehouse LOAD_M']];
    const inner = `
    <div class="head"><div><h1>${r.job}<span class="id">${r.id}</span></h1><div style="margin-top:8px">${lamp(r.k, r.status)}</div>
      <p class="runin">${[['Started', r.started], ['Duration', r.duration], ['Trigger', r.trigger], ['Code', r.code], ['Queue', r.queue], ['Priority', r.priority]].map(([l, v]) => `<span>${l} <b>${esc(v)}</b></span>`).join('')}</p></div>
      <div class="acts"><a class="ext" href="#" onclick="return false">Temporal ${I('external', 13)}</a><a class="ext" href="#" onclick="return false">Trace ${I('external', 13)}</a><button class="btn">Cancel</button><button class="btn stop">Terminate</button><button class="btn pri">${I('refresh', 13)} Re-run from failed step</button></div></div>
    <section class="blk"><h2>Dispatch diagram <small>each lane is a step · ${r.started} → now · ${r.duration}</small></h2>
      <div class="disp"><div class="dhead"><span></span><div class="t"><span>11:00</span><span>11:10</span><span>11:20</span><span>11:30</span></div><span></span></div>${lanes}
        <div class="now" style="left:calc(232px + 8px + 12px + (100% - 232px - 150px - 16px - 24px) * .9667)"><b>11:29</b></div></div></section>
    <section class="blk"><h2>Forecast <small>from the last 30 runs of this job</small></h2>
      <div class="row" style="grid-template-columns:150px minmax(0,1fr)">${lamp('warn', 'Predicted finish')}<span>11:41, usually 11:38 (give or take 6 minutes). Try 3 adds about 3 minutes.</span></div>
      <div class="row" style="grid-template-columns:150px minmax(0,1fr)"><span class="meta">Critical path</span><span>4 of 5 steps, 22 of 27 minutes. Slowest: <span class="mn">copy_into_snowflake</span></span></div>
      <div class="row" style="grid-template-columns:150px minmax(0,1fr)"><span class="meta">Step cache</span><span>0 of 5 steps reused. A step is reused when its inputs, source cursor and code version match a finished run.</span></div></section>
    <section class="blk"><h2>Event history <small>6 of 6, straight from Temporal</small><span class="r"><a class="ext" href="#" onclick="return false">All events ${I('external', 13)}</a></span></h2><div class="events">${events.map(([t, e, m]) => `<div class="t">${t}</div><div class="e">${e}</div><div>${esc(m)}</div>`).join('')}</div></section>`;
    let dr = '';
    if (sel) {
      const live = sel.name === r.selected.name;
      dr = drawer(sel.name, sel.type + ' · started ' + sel.start, sel.k, sel.status,
        live ? `<p class="say" style="--c:var(--lamp-run)">${esc(r.selected.note)}</p>${kv(r.selected.facts)}<div><div class="lab">Last error</div><div class="err">${esc(r.selected.error)}</div></div>` : `<p class="say">${esc(sel.status)}. Nothing to show yet.</p>`,
        live ? `<button class="btn" data-keep data-copy>${I('copy', 13)} Copy error</button><a class="btn" href="#" onclick="return false">Open in Temporal ${I('external', 13)}</a>` : '');
    }
    return shell(`<a href="#runs">Runs</a> / <a href="#jobs">${r.job}</a> / ${r.id}`, inner, dr);
  }

  /* ---------- Asset ---------- */
  function map() {
    const L = D.asset.lineage, X = [24, 290, 556, 800], y = (i) => 62 + i * 54, ym = y(1.5);
    const col = (k) => `var(--${colour[k === 'ok' ? 'ok' : k]})`;
    let g = `<text class="hd" x="${X[0]}" y="22">Source</text><text class="hd" x="${X[1]}" y="22">RAW</text><text class="hd" x="${X[2]}" y="22">CLEAN</text><text class="hd" x="${X[3]}" y="22">SEMANTIC</text>`;
    L.forEach((r, i) => {
      const yy = y(i), bad = r.k === 'fail';
      g += `<path class="rail" d="M${X[0]},${yy} H${X[2]}"/><path class="rail ${bad ? 'bad' : ''}" d="M${X[2]},${yy} C${X[2] + 90},${yy} ${X[3] - 90},${ym} ${X[3]},${ym}"/>`;
      g += [[X[0], r.src, r.job, r.k], [X[1], r.raw, 'as loaded', r.k === 'fail' ? 'ok' : r.k], [X[2], r.clean, bad ? 'check failed' : 'same columns, typed', r.k === 'run' ? 'idle' : r.k]]
        .map(([x, t, s, k]) => `<circle class="stn" cx="${x}" cy="${yy}" r="5" stroke="${col(k)}"/><text class="st" x="${x}" y="${yy - 12}">${esc(t)}</text><text class="sb" x="${x + 12}" y="${yy + 19}">${esc(s)}</text>`).join('');
    });
    g += `<circle cx="${X[3]}" cy="${ym}" r="7" fill="${col('run')}"/><text class="st" x="${X[3] - 4}" y="${ym - 16}">CUSTOMER_360</text><text class="sb" x="${X[3] - 4}" y="${ym + 24}">joins 4 CLEAN tables</text>`;
    return `<svg class="map" viewBox="0 0 960 ${y(3) + 40}" width="100%" role="img" aria-label="Lineage from four sources to CUSTOMER_360">${g}</svg>`;
  }
  function asset() {
    S.subject = D.asset.name;
    const a = D.asset, lead = (new Date(Date.UTC(2026, 8, 18)).getUTCDay() + 6) % 7;
    const days = Array.from({ length: lead }, () => 'none').concat(Array.from({ length: 90 }, (_, i) => a.partKind(i)));
    const inner = `
    <div class="head"><div><h1 style="font-size:22px;word-break:break-all">${a.name}</h1><div style="margin-top:8px">${lamp(a.k, a.status)}</div><p class="lede">${a.sub}</p>
      <p class="runin"><span>Rows <b>${a.rows}</b></span><span>Last built <b>${a.built}</b></span><span>Owner <b>${a.owner}</b></span><span><b>${esc(a.freshness)}</b></span></p></div>
      <div class="acts"><button class="btn pri">Materialize</button></div></div>
    <nav class="index"><a href="#asset" data-sc="lin">Lineage</a><a href="#asset" data-sc="par">Partitions<span class="n">90</span></a><a href="#asset" data-sc="mat">Materializations<span class="n">30</span></a><a href="#asset" data-sc="chk">Checks<span class="n">3</span></a><a href="#asset" data-sc="col">Columns<span class="n">24</span></a></nav>
    <section class="blk" id="lin"><h2>Lineage <small>table level, 2 hops up</small></h2>${map()}</section>
    <section class="blk" id="par"><h2>Daily partitions <small>18 Sep to 16 Dec · 37 built, 4 running, 2 failed, 47 missing</small></h2>
      <div class="cal">${days.map((k, i) => `<i data-k="${k}" title="${k}"></i>`).join('')}</div>
      <div class="legend">${[['ok', 'Built'], ['run', 'Running'], ['fail', 'Failed']].map(([k, l]) => lamp(k, l, true)).join('')}<span class="lamp q" style="--c:var(--faint)"><span style="width:10px;height:10px;border:1px solid var(--faint);border-radius:3px;display:inline-block"></span>Missing</span><span class="acts" style="margin-left:auto"><button class="btn sm">Retry failed partitions</button><button class="btn sm">Materialize missing…</button></span></div>
      <h3 class="sub">By region <small>last 30 days, a second partition dimension</small></h3>
      <div class="cal multi">${['AMER', 'EMEA', 'APAC'].map((rg, r) => `<span class="meta">${rg}</span>` + Array.from({ length: 30 }, (_, i) => `<i data-k="${(i * 7 + r * 11) % 29 === 0 ? 'fail' : i > 27 ? 'run' : (i * 5 + r * 3) % 23 === 0 ? 'idle' : 'ok'}" title="${rg}, day ${i + 1}"></i>`).join('')).join('')}</div></section>
    <section class="blk" id="mat"><h2>Materializations <small>each build of this asset, newest first</small></h2>
      ${(() => { const rows = [['11:09', '3fd0a8c1', 'ok', 1841220, 3, '3m 12s', 'all checks passed'], ['10:09', 'a41c77d2', 'ok', 1838977, 2243, '3m 04s', 'all checks passed'], ['09:09', '9be07310', 'ok', 1836734, 2301, '3m 20s', 'all checks passed'], ['08:09', '1c5aa3e8', 'warn', 1834433, 2198, '3m 41s', 'volume 12% under the usual'], ['07:09', 'e02d9b14', 'ok', 1832235, 2250, '3m 09s', 'all checks passed'], ['06:09', '77a0c3f5', 'fail', 1829985, 0, '0m 52s', 'arr_non_negative failed']];
        const pts = [1.62, 1.64, 1.66, 1.67, 1.7, 1.71, 1.73, 1.75, 1.77, 1.78, 1.79, 1.8, 1.8, 1.81, 1.82, 1.83, 1.83, 1.84].map((v, i, a) => `${i * 14},${42 - (v - 1.6) * 170}`).join(' ');
        return `<div class="spark"><svg viewBox="0 0 238 48" width="238" height="48" role="img" aria-label="Row count over the last 18 builds, rising from 1.62M to 1.84M"><polyline points="${pts}" fill="none" stroke="var(--lamp-run)" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="meta">Rows, last 18 builds: 1.62M to 1.84M</span></div>`
          + `<div class="row hd" style="grid-template-columns:132px 70px 92px 110px 90px minmax(0,1fr)"><span>Built</span><span>Run</span><span class="r">Rows</span><span class="r">Added</span><span class="r">Took</span><span>Checks</span></div>`
          + rows.map(([t, id, k, n, add, took, chk]) => `<div class="row" style="grid-template-columns:132px 70px 92px 110px 90px minmax(0,1fr)">${lamp(k, 'Today ' + t)}<a class="mn" href="#run">${id.slice(0, 6)}</a><span class="r">${(n / 1e6).toFixed(2)}M</span><span class="r">${add ? '+' + add.toLocaleString('en-US') : '—'}</span><span class="r">${took}</span><span class="meta">${chk}</span></div>`).join(''); })()}</section>
    <section class="blk" id="chk"><h2>Checks <small>2 blocking, 1 freshness</small></h2>${a.checks.map((c) => `<div class="row" style="grid-template-columns:132px minmax(0,1fr) minmax(0,1.6fr)">${lamp(c.k, c.status)}<span class="nm">${c.name}</span><span class="meta">${esc(c.meta)}</span></div>`).join('')}</section>
    <section class="blk" id="col"><h2>Columns <small>5 of 24 shown</small></h2>${a.columns.map(([n, t, gv]) => `<div class="row" style="grid-template-columns:minmax(0,1fr) 180px 200px"><span class="nm">${n}</span><span class="meta">${t}</span><span class="meta">${gv}</span></div>`).join('')}</section>`;
    return shell(`<a href="#assets">Assets</a> / ${a.name.split('.')[0]}`, inner);
  }

  const V = { overview, run, asset };
  const BIND = {};
  const parse = () => { const [r, q] = (location.hash || '#overview').slice(1).split('?'); const st = new URLSearchParams(q || '').get('state') || ''; return [r || 'overview', STATES.includes(st) ? st : '']; };
  const TITLES = { overview: 'Overview', runs: 'Runs', run: 'Run', alerts: 'Alerts', jobs: 'Jobs', assets: 'Assets', asset: 'Asset', quality: 'Quality', governance: 'Governance', workers: 'Workers', automation: 'Automation', sources: 'Sources', approvals: 'Approvals', timeline: 'Runs timeline', lineage: 'Lineage', dlq: 'Dead-letter queue', utilities: 'Utilities', cred: 'Credential rotation', activity: 'Activity', setup: 'Settings' };
  const skeleton = (n = 8) => Array.from({ length: n }, (_, i) => `<div class="skel" aria-hidden="true"><i style="width:${70 + (i * 37) % 40}px"></i><i style="width:${160 + (i * 53) % 120}px"></i><i style="flex:1;max-width:${200 + (i * 29) % 160}px"></i></div>`).join('');
  const stateBlock = (kind, what) => kind === 'loading'
    ? `<div role="status" aria-live="polite" aria-label="Loading">${skeleton(8)}</div>`
    : `<div class="state err" role="alert"><h3>Cannot reach the control plane</h3><p>The request for ${esc(what)} did not answer in 10 seconds. What you see is not out of date, it is missing. Runs in Temporal are not affected.</p><div class="acts"><button class="btn pri" data-keep data-retry>Try again</button><a class="ext" href="#" onclick="return false">Temporal UI ${I('external', 13)}</a></div></div>`;
  function render() {
    const [r, st] = parse(); S.route = r; S.state = st; S.subject = '';
    const f = V[r], app = document.getElementById('app');
    const keepScroll = app.firstChild ? window.scrollY : 0;
    if (!f) app.innerHTML = shell(r, `<div class="head"><div><h1>Not found</h1><p class="lede">There is no page called “${esc(r)}”.</p></div></div><div class="state"><h3>Nothing here</h3><p>Pick a page from the menu, or search.</p><div class="acts"><a class="btn pri" href="#overview">Go to Overview</a></div></div>`);
    else if (st === 'loading' || st === 'error') app.innerHTML = shell(TITLES[r] || r, `<div class="head"><div><h1>${TITLES[r] || r}</h1></div></div><section class="blk">${stateBlock(st, (TITLES[r] || r).toLowerCase())}</section>`);
    else app.innerHTML = f();
    document.title = (TITLES[r] || 'Data Framework') + ' · Data Framework';
    bind();
    if (keepScroll) window.scrollTo(0, keepScroll);
  }
  function bind() {
    const $ = (s) => [...document.querySelectorAll(s)];
    $('[data-close]').forEach((b) => b.onclick = () => { S.sel[S.route] = null; if (window.BX.listClose) window.BX.listClose(S.route); render(); });
    $('[data-nav]').forEach((b) => b.onclick = () => { S.navOpen = !S.navOpen; render(); });
    $('.shell.nav-open').forEach((sh) => sh.onclick = (e) => { if (e.target === sh) { S.navOpen = false; render(); } });
    $('.side a').forEach((a) => a.onclick = () => { S.navOpen = false; });
    $('[data-tt]').forEach((b) => b.onclick = () => BX.toggleTheme());
    $('[data-search]').forEach((b) => b.onclick = () => BX.focusSearch());
    $('[data-retry]').forEach((b) => b.onclick = () => { location.hash = S.route; });
    $('[data-copy]').forEach((b) => b.onclick = () => { try { navigator.clipboard.writeText(D.run.selected.error); } catch (e) { /* clipboard blocked */ } toast('Error copied.'); });
    if (S.route === 'overview') $('.row[data-i]').forEach((r) => r.onclick = (e) => { if (e.target.closest('a,button')) return; S.sel.overview = +r.dataset.i; render(); });
    if (S.route === 'run') $('.lane').forEach((r) => r.onclick = () => { S.sel.run = r.dataset.s; render(); });
    if (S.route === 'asset') $('[data-sc]').forEach((a) => a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.sc).scrollIntoView({ behavior: 'smooth' }); });
    BX.bindSearch();
    if (BIND[S.route]) BIND[S.route]($);
  }
  function toast(t) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200);
  }
  const head = (title, lede, acts = '', runin = '') => `<div class="head"><div><h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${runin}</div><div class="acts">${acts}</div></div>`;
  window.BX = { D, I, esc, lamp, shell, drawer, kv, colour, strip, stripHtml, S, V, BIND, render, bind, toast, head, NAV, lists: {}, skeleton, stateBlock };
})();
