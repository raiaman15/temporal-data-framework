/* Design B (interface-design): "Dispatch Board". Ledger rows, run strips, one dispatch diagram, drawer detail. */
(() => {
  const D = window.DF, I = window.ICON;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lamp = (k, t, q) => `<span class="lamp ${q ? 'q' : ''}" data-k="${k}">${esc(t)}</span>`;
  const NAV = [
    ['Monitor', [['overview', 'Overview', 'overview'], ['runs', 'Runs', 'runs'], ['alerts', 'Alerts', 'alerts', 3]]],
    ['Data', [['jobs', 'Jobs', 'jobs', 132], ['assets', 'Assets', 'assets'], ['quality', 'Quality', 'quality'], ['governance', 'Governance', 'governance']]],
    ['Operate', [['workers', 'Workers', 'workers'], ['utilities', 'Utilities', 'utilities']]],
    ['Admin', [['activity', 'Activity', 'activity'], ['setup', 'Settings', 'settings']]],
  ];
  const narrow = matchMedia('(max-width: 900px)').matches;
  const PARENT = { run: 'runs', asset: 'assets', cred: 'utilities' };
  const S = { route: 'overview', sel: { overview: null, jobs: narrow ? null : 'ingest_cxsmapi', run: narrow ? null : 'copy_into_snowflake', asset: null }, filter: 'all', q: '' };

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
  <div class="shell ${drawer ? 'docked' : ''}">
    <aside class="side"><div class="brand"><i></i>Data Framework</div>
      <nav>${NAV.map(([g, it]) => `<h6>${g}</h6>` + it.map(([r, l, ic, c]) => `<a href="#${r}" class="${PARENT[S.route] === r || S.route === r ? 'on' : ''}">${I(ic, 16)}${l}${c ? `<span class="c">${c}</span>` : ''}</a>`).join('')).join('')}</nav>
      <div class="foot"><div>${lamp('ok', D.env.name, true)} <span class="mono" style="color:var(--pencil);font-size:11px;margin-left:6px">Temporal ${D.env.temporal}</span></div><div>${D.env.user} · ${D.env.team}</div></div></aside>
    <div class="main"><div class="bar"><div class="crumb">${crumb}</div><label class="find">${I('search', 14)}<input placeholder="Search assets, jobs, runs" aria-label="Search"><kbd>⌘K</kbd></label><a class="ext" href="#" onclick="return false">Temporal UI ${I('external', 13)}</a></div>${inner}</div>
    ${drawer}
  </div>`;
  const drawer = (title, sub, k, status, body, acts) => `<aside class="drawer" aria-label="Details"><button class="x" data-close aria-label="Close">${I('x', 16)}</button><div><h3>${esc(title)}</h3><div class="sub">${esc(sub)}</div><div style="margin-top:8px">${lamp(k, status)}</div></div>${body}<div class="acts">${acts}</div></aside>`;
  const kv = (rows) => `<dl class="kv">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  const colour = { ok: 'lamp-go', run: 'lamp-run', fail: 'lamp-stop', warn: 'lamp-hold', wait: 'lamp-hold', idle: 'lamp-idle' };

  /* ---------- Overview ---------- */
  function overview() {
    const s = D.stats, a = S.sel.overview !== null ? D.attention[S.sel.overview] : null, max = Math.max(...D.hourly.map((h) => h[0] + h[1]));
    const inner = `
    <div class="head"><div><h1>${D.attention.length} things need you.</h1>
      <p class="runin"><span><b>${s.jobs}</b> jobs</span><span><b>${s.assets.toLocaleString()}</b> assets</span><span><b>${s.runs24h.toLocaleString()}</b> runs in 24 h, <b>${s.failed24h}</b> failed</span><span><b>${s.credits}</b> credits today (avg ${s.creditsAvg})</span><span>${D.env.date} ${D.env.now} UTC</span></p></div></div>
    <section class="blk"><h2>Needs attention <small>newest first</small></h2>
      ${D.attention.map((x, i) => `<div class="row ${S.sel.overview === i ? 'sel' : ''}" data-i="${i}" style="grid-template-columns:132px minmax(0,1.1fr) minmax(0,1.4fr) 120px">
        ${lamp(x.k, x.status)}<span class="nm">${esc(x.title)}</span><span class="meta">${esc(x.meta)}</span><span class="go">${x.k === 'wait' ? '<button class="btn sm pri" data-act>Approve</button>' : ''}<a class="btn sm" href="#${x.go}">Open</a></span></div>`).join('')}</section>
    <section class="blk"><h2>Last 24 hours <small>one cell per hour, darker means more runs · red mark means failures</small></h2>
      <div class="hours" role="img" aria-label="Runs per hour">${D.hourly.map(([o, f], i) => `<div class="${f ? 'f' : ''}" title="${o + f} runs, ${f} failed" style="opacity:${(0.25 + 0.75 * (o + f) / max).toFixed(2)}"></div>`).join('')}</div>
      <div class="hours-ax"><span>12:00</span><span>18:00</span><span>00:00</span><span>06:00</span><span>11:00</span></div></section>
    <section class="blk"><h2>Running now <small>2</small></h2>
      ${D.jobs.filter((j) => j.k === 'run').map((j) => `<div class="row" onclick="location.hash='run'" style="grid-template-columns:132px minmax(0,1fr) 220px 120px">${lamp('run', j.status)}<span class="nm">${j.name}</span><span>${stripHtml(strip(j))}</span><span class="meta r pn">started ${j.last}</span></div>`).join('')}</section>`;
    const dr = a ? drawer(a.title, a.meta, a.k, a.status, `<p class="say" style="--c:var(--${colour[a.k]})">${esc(a.meta)}</p>`, `<a class="btn pri" href="#${a.go}">Open</a><button class="btn">Snooze</button>`) : '';
    return shell('Overview', inner, dr);
  }

  /* ---------- Jobs ---------- */
  function jobs() {
    const f = S.filter, q = S.q.toLowerCase();
    const rows = D.jobs.filter((j) => (f === 'all' || (f === 'bad' ? j.k === 'fail' || j.k === 'warn' : f === 'run' ? j.k === 'run' : j.k === 'idle')) && j.name.includes(q));
    const sel = D.jobs.find((j) => j.name === S.sel.jobs);
    const cols = 'grid-template-columns:116px minmax(0,1.2fr) 160px minmax(0,1fr) 56px 126px 64px';
    const inner = `
    <div class="head"><div><h1>Jobs</h1><p class="lede">132 jobs on one standard structure. The strip is each job's last 24 runs, newest on the right.</p></div><div class="acts"><button class="btn">Add source</button><button class="btn pri">${I('play', 13)} Run job</button></div></div>
    <section class="blk" style="margin-top:-8px"><div class="tools"><div class="seg">${[['all', 'All'], ['bad', 'Needs a look'], ['run', 'Running'], ['idle', 'Paused']].map(([k, l]) => `<button data-f="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label class="find">${I('search', 14)}<input id="jq" placeholder="Search 132 jobs" value="${esc(S.q)}"></label><span class="pn" style="color:var(--pencil)">${rows.length} of 10 shown</span></div>
      <div class="row hd" style="${cols}"><span>Status</span><span>Job</span><span>Last 24 runs</span><span>Trigger</span><span class="r">Last</span><span class="r">Next</span><span class="r">Credits</span></div>
      ${rows.map((j) => `<div class="row ${sel && sel.name === j.name ? 'sel' : ''}" data-n="${j.name}" style="${cols}">${lamp(j.k, j.status)}<span class="nm">${j.name}</span><span>${stripHtml(strip(j))}</span><span class="meta">${esc(j.trigger)}</span><span class="r">${j.last}</span><span class="r meta">${esc(j.next)}</span><span class="r">${j.credits}</span></div>`).join('') || '<div class="row" style="cursor:default;color:var(--pencil)">No jobs match.</div>'}
    </section>`;
    const dr = sel ? drawer(sel.name, sel.kind + ' · ' + sel.trigger, sel.k, sel.status,
      `<div><div class="lab">Last 24 runs</div>${stripHtml(strip(sel))}</div><p class="say" style="--c:var(--${colour[sel.k]})">${esc(sel.note)}</p>${kv([['Writes', sel.writes], ['Task queue', sel.queue], ['Owner', 'data-platform · tier ' + sel.tier], ['Retries', '3, backoff 30 s to 5 min'], ['Credits, 7 days', sel.credits]])}`,
      `<button class="btn pri">${I('play', 13)} Run now…</button><button class="btn">${I('pause', 13)} Pause</button><a class="btn" href="#runs">Runs</a>`) : '';
    return shell('Jobs', inner, dr);
  }

  /* ---------- Run ---------- */
  function run() {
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
    <section class="blk"><h2>Event history <small>6 of 6, straight from Temporal</small><span class="r"><a class="ext" href="#" onclick="return false">All events ${I('external', 13)}</a></span></h2><div class="events">${events.map(([t, e, m]) => `<div class="t">${t}</div><div class="e">${e}</div><div>${esc(m)}</div>`).join('')}</div></section>`;
    let dr = '';
    if (sel) {
      const live = sel.name === r.selected.name;
      dr = drawer(sel.name, sel.type + ' · started ' + sel.start, sel.k, sel.status,
        live ? `<p class="say" style="--c:var(--lamp-run)">${esc(r.selected.note)}</p>${kv(r.selected.facts)}<div><div class="lab">Last error</div><div class="err">${esc(r.selected.error)}</div></div>` : `<p class="say">${esc(sel.status)}. Nothing to show yet.</p>`,
        live ? `<button class="btn">${I('copy', 13)} Copy error</button><a class="btn" href="#" onclick="return false">Open in Temporal ${I('external', 13)}</a>` : '');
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
    const a = D.asset, lead = (new Date(Date.UTC(2026, 8, 18)).getUTCDay() + 6) % 7;
    const days = Array.from({ length: lead }, () => 'none').concat(Array.from({ length: 90 }, (_, i) => a.partKind(i)));
    const inner = `
    <div class="head"><div><h1 style="font-size:22px;word-break:break-all">${a.name}</h1><div style="margin-top:8px">${lamp(a.k, a.status)}</div><p class="lede">${a.sub}</p>
      <p class="runin"><span>Rows <b>${a.rows}</b></span><span>Last built <b>${a.built}</b></span><span>Owner <b>${a.owner}</b></span><span><b>${esc(a.freshness)}</b></span></p></div>
      <div class="acts"><button class="btn pri">Materialize</button></div></div>
    <nav class="index"><a href="#asset" data-sc="lin">Lineage</a><a href="#asset" data-sc="par">Partitions<span class="n">90</span></a><a href="#asset" data-sc="chk">Checks<span class="n">3</span></a><a href="#asset" data-sc="col">Columns<span class="n">24</span></a></nav>
    <section class="blk" id="lin"><h2>Lineage <small>table level, 2 hops up</small></h2>${map()}</section>
    <section class="blk" id="par"><h2>Daily partitions <small>18 Sep to 16 Dec · 37 built, 4 running, 2 failed, 47 missing</small></h2>
      <div class="cal">${days.map((k, i) => `<i data-k="${k}" title="${k}"></i>`).join('')}</div>
      <div class="legend">${[['ok', 'Built'], ['run', 'Running'], ['fail', 'Failed']].map(([k, l]) => lamp(k, l, true)).join('')}<span class="lamp q" style="--c:var(--faint)"><span style="width:10px;height:10px;border:1px solid var(--faint);border-radius:3px;display:inline-block"></span>Missing</span></div></section>
    <section class="blk" id="chk"><h2>Checks <small>2 blocking, 1 freshness</small></h2>${a.checks.map((c) => `<div class="row" style="grid-template-columns:132px minmax(0,1fr) minmax(0,1.6fr)">${lamp(c.k, c.status)}<span class="nm">${c.name}</span><span class="meta">${esc(c.meta)}</span></div>`).join('')}</section>
    <section class="blk" id="col"><h2>Columns <small>5 of 24 shown</small></h2>${a.columns.map(([n, t, gv]) => `<div class="row" style="grid-template-columns:minmax(0,1fr) 180px 200px"><span class="nm">${n}</span><span class="meta">${t}</span><span class="meta">${gv}</span></div>`).join('')}</section>`;
    return shell(`<a href="#assets">Assets</a> / ${a.name.split('.')[0]}`, inner);
  }

  const V = { overview, jobs, run, asset };
  const BIND = {};
  function render() {
    const r = (location.hash || '#overview').slice(1); S.route = r;
    const f = V[r];
    document.getElementById('app').innerHTML = f ? f() : shell(r, '<div class="head"><div><h1>Not found</h1></div></div>');
    bind();
  }
  function bind() {
    const $ = (s) => [...document.querySelectorAll(s)];
    $('[data-close]').forEach((b) => b.onclick = () => { S.sel[S.route] = null; render(); });
    if (S.route === 'overview') $('.row[data-i]').forEach((r) => r.onclick = (e) => { if (e.target.closest('a,button')) return; S.sel.overview = +r.dataset.i; render(); });
    if (S.route === 'jobs') {
      $('.row[data-n]').forEach((r) => r.onclick = () => { S.sel.jobs = r.dataset.n; render(); });
      $('[data-f]').forEach((b) => b.onclick = () => { S.filter = b.dataset.f; render(); });
      const q = $('#jq')[0]; q.oninput = () => { S.q = q.value; const p = q.selectionStart; render(); const n = $('#jq')[0]; n.focus(); n.setSelectionRange(p, p); };
    }
    if (S.route === 'run') $('.lane').forEach((r) => r.onclick = () => { S.sel.run = r.dataset.s; render(); });
    if (S.route === 'asset') $('[data-sc]').forEach((a) => a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.sc).scrollIntoView({ behavior: 'smooth' }); });
    if (BIND[S.route]) BIND[S.route]($);
    $('button.btn:not([data-keep])').forEach((b) => { if (!b.onclick) b.onclick = () => toast('Prototype only. Nothing is sent.'); });
  }
  function toast(t) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
  }
  const head = (title, lede, acts = '', runin = '') => `<div class="head"><div><h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${runin}</div><div class="acts">${acts}</div></div>`;
  window.BX = { D, I, esc, lamp, shell, drawer, kv, colour, strip, stripHtml, S, V, BIND, render, bind, toast, head };
})();
