/* Design A (ui-ux-pro-max): app shell, dense table, detail panel. */
(() => {
  const D = window.DF, I = window.ICON;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = (k, t) => `<span class="st" data-k="${k}">${esc(t)}</span>`;
  const NAV = [
    ['Monitor', [['overview', 'Overview', 'overview'], ['run', 'Runs', 'runs'], ['alerts', 'Alerts', 'alerts', 3]]],
    ['Data', [['jobs', 'Jobs', 'jobs', 132], ['asset', 'Assets', 'assets'], ['quality', 'Quality', 'quality'], ['gov', 'Governance', 'governance']]],
    ['Operate', [['workers', 'Workers', 'workers'], ['utils', 'Utilities', 'utilities']]],
    ['Admin', [['activity', 'Activity', 'activity'], ['settings', 'Settings', 'settings']]],
  ];
  const narrow = matchMedia('(max-width: 760px)').matches;
  const S = { route: 'overview', sel: { overview: null, jobs: narrow ? null : 'ingest_cxsmapi', run: 'copy_into_snowflake', asset: null }, jobFilter: 'all', q: '', tab: 'lin' };

  const shell = (inner) => `
  <div class="shell">
    <aside class="side">
      <div class="brand"><i>df</i><b>Data Framework</b></div>
      <nav class="nav">${NAV.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([r, l, ic, c]) =>
        `<a href="#${r}" class="${S.route === r ? 'on' : ''}">${I(ic, 16)}<span>${l}</span>${c ? `<span class="cnt num">${c}</span>` : ''}</a>`).join('')).join('')}</nav>
      <div class="foot">
        <div class="pill-env">${st('ok', D.env.name)}<span class="dim mono" style="font-size:11px">Temporal ${D.env.temporal}</span></div>
        <div class="who"><span class="av">A</span><span>${D.env.user}</span><span class="dim" style="margin-left:auto">${D.env.team}</span></div>
      </div>
    </aside>
    <div class="main">
      <header class="top">
        <label class="search">${I('search', 16)}<input placeholder="Search assets, jobs, runs and checks" aria-label="Search"><kbd>⌘K</kbd></label>
        <span class="sp"></span>
        <a class="btn sm" href="#" onclick="return false">Temporal UI ${I('external', 14)}</a>
        <button class="btn sm ico" id="theme" aria-label="Toggle theme">${I(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 16)}</button>
      </header>
      <main class="page">${inner}</main>
    </div>
  </div>`;

  const head = (title, sub, acts = '', crumb = '') => `<div><div class="ph"><div>${crumb ? `<div class="crumb">${crumb}</div>` : ''}<h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="acts">${acts}</div></div></div>`;
  const panel = (title, k, status, body) => `<aside class="panel" aria-label="Details"><header><div><h3>${esc(title)}</h3><div style="margin-top:4px">${st(k, status)}</div></div><button class="x" data-close aria-label="Close">${I('x', 16)}</button></header><div class="body">${body}</div></aside>`;
  const kv = (rows) => `<dl class="kv">${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;

  /* ---------- Overview ---------- */
  function overview() {
    const s = D.stats, max = Math.max(...D.hourly.map((h) => h[0] + h[1]));
    return head('Overview', `What needs you now across ${s.jobs} jobs and ${s.assets.toLocaleString()} assets · ${D.env.date} ${D.env.now} UTC`) + `
    <section class="strip" aria-label="Summary">
      <div><div class="l">Runs, 24 h</div><div class="v num">${s.runs24h.toLocaleString()}</div><div class="s">${s.failed24h} failed</div></div>
      <div><div class="l">Need attention</div><div class="v num" style="color:var(--warn)">${s.attention}</div><div class="s">${s.checksFailed} failed check, ${s.late} late or held</div></div>
      <div><div class="l">Snowflake credits today</div><div class="v num">${s.credits}</div><div class="s">7-day average ${s.creditsAvg}</div></div>
      <div><div class="l">Workers</div><div class="v num">11 / 11</div><div class="s">all task queues have pollers</div></div>
    </section>
    <div class="work ${S.sel.overview ? 'has-panel' : ''}">
      <div style="display:grid;gap:16px;min-width:0">
        <section class="card"><h2>Needs attention <span class="n num">${D.attention.length}</span><span class="r">Newest first</span></h2>
          <table><thead><tr><th>Status</th><th>Item</th><th>Detail</th><th></th></tr></thead><tbody>
          ${D.attention.map((a, i) => `<tr data-i="${i}" class="${S.sel.overview === i ? 'sel' : ''}"><td>${st(a.k, a.status)}</td><td><span class="nm">${esc(a.title)}</span></td><td class="dim">${esc(a.meta)}</td><td class="r dim">${I('chevron', 14)}</td></tr>`).join('')}
          </tbody></table></section>
        <section class="card"><h2>Runs per hour <span class="r">last 24 h · failures in red</span></h2>
          <div class="bars" role="img" aria-label="Runs per hour, last 24 hours">${D.hourly.map(([o, f], i) => `<div class="b" title="${o + f} runs, ${f} failed"><i class="f" style="height:${f ? Math.max(f * 4, 3) : 0}px"></i><i style="height:${(o / max) * 96}px"></i></div>`).join('')}</div>
          <div class="axis"><span>12:00</span><span>18:00</span><span>00:00</span><span>06:00</span><span>11:00</span></div></section>
      </div>
      ${S.sel.overview !== null ? (() => { const a = D.attention[S.sel.overview]; return panel(a.title, a.k, a.status, `<div class="note" style="--c:var(--${a.k})">${esc(a.meta)}</div><div class="acts-col"><a class="btn pri" href="#${a.go}">Open</a><button class="btn">Snooze</button></div>`); })() : ''}
    </div>`;
  }

  /* ---------- Jobs ---------- */
  function jobs() {
    const f = S.jobFilter, q = S.q.toLowerCase();
    const rows = D.jobs.filter((j) => (f === 'all' || (f === 'bad' ? j.k === 'fail' || j.k === 'warn' : f === 'idle' ? j.k === 'idle' : j.k === 'run')) && j.name.includes(q));
    const sel = D.jobs.find((j) => j.name === S.sel.jobs);
    return head('Jobs', '132 jobs. Ingestion, dbt and operations, one standard structure.', `<button class="btn">Add source</button><button class="btn pri">${I('play', 14)} Run job</button>`) + `
    <div class="work ${sel ? 'has-panel' : ''}">
      <section class="card">
        <div class="tools"><label class="search">${I('search', 14)}<input id="jq" placeholder="Search 132 jobs" value="${esc(S.q)}"></label>
          ${[['all', 'All'], ['bad', 'Needs a look'], ['run', 'Running'], ['idle', 'Paused']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}
          <span class="dim" style="margin-left:auto;font-size:12px">${rows.length} of 10 shown</span></div>
        <table><thead><tr><th>Status</th><th>Job</th><th>Trigger</th><th>Last run</th><th>Next</th><th>Queue</th><th class="r">Credits 7d</th></tr></thead><tbody>
        ${rows.map((j) => `<tr data-n="${j.name}" class="${sel && sel.name === j.name ? 'sel' : ''}"><td>${st(j.k, j.status)}</td><td><span class="nm">${j.name}</span></td><td class="dim trig" title="${esc(j.trigger)}">${esc(j.trigger)}</td><td class="num">${j.last}</td><td class="num dim">${esc(j.next)}</td><td class="dim mono" style="font-size:12px">${j.queue}</td><td class="r num">${j.credits}</td></tr>`).join('') || '<tr><td colspan="7" class="dim" style="padding:24px;text-align:center">No jobs match.</td></tr>'}
        </tbody></table></section>
      ${sel ? panel(sel.name, sel.k, sel.status, `<div class="note" style="--c:var(--${sel.k})">${esc(sel.note)}</div>
        ${kv([['Type', sel.kind], ['Trigger', sel.trigger], ['Writes', sel.writes], ['Task queue', sel.queue], ['Owner', 'data-platform · tier ' + sel.tier], ['Retries', '3, backoff 30 s to 5 min'], ['Credits, 7 days', sel.credits]])}
        <div class="acts-col"><button class="btn pri">${I('play', 14)} Run now…</button><button class="btn">${I('pause', 14)} Pause</button><a class="btn" href="#run">Runs</a><a class="btn" href="#" onclick="return false">Temporal ${I('external', 14)}</a></div>`) : ''}
    </div>`;
  }

  /* ---------- Run detail ---------- */
  function run() {
    const r = D.run, sel = r.steps.find((s) => s.name === S.sel.run) || r.steps[2], W = r.axis.min;
    const pct = (m) => (m / W * 100).toFixed(2) + '%';
    const ticks = ['11:00', '11:10', '11:20', '11:30'];
    return head(`${r.job} <span class="dim mono" style="font-size:13px;font-weight:400">${r.id}</span> &nbsp;${st(r.k, r.status)}`, '',
      `<a class="btn sm" href="#" onclick="return false">Temporal ${I('external', 13)}</a><a class="btn sm" href="#" onclick="return false">Trace ${I('external', 13)}</a><button class="btn">Cancel</button><button class="btn dng">Terminate</button><button class="btn pri">${I('refresh', 14)} Re-run from failed step</button>`,
      `<a href="#run">Runs</a> / <a href="#jobs">${r.job}</a> / ${r.id}`) + `
    <section class="facts">${[['Started', r.started], ['Duration', r.duration], ['Trigger', r.trigger], ['Asset', r.asset], ['Code', r.code], ['Task queue', r.queue], ['Priority', r.priority]].map(([l, v]) => `<div><div class="l">${l}</div><div class="v ${/^\d/.test(v) ? 'num' : ''}">${esc(v)}</div></div>`).join('')}</section>
    <section class="card"><h2>Timeline <span class="r">${r.started} → now · ${r.duration}</span></h2>
      <div class="gantt"><div class="g-axis"><div></div><div>${ticks.map((t) => `<span>${t}</span>`).join('')}</div></div>
      ${r.steps.slice(0, 5).map((s) => `<div class="g-row ${s.name === sel.name ? 'on' : ''}" data-s="${s.name}"><div class="nm">${s.name}</div><div class="g-track">${s.seg.map(([a, b, k, l]) => `<span class="g-seg" data-k="${k}" style="left:${pct(a)};width:${pct(b - a)}">${l || ''}</span>`).join('')}</div></div>`).join('')}
      <div class="g-now" style="left:calc(172px + (100% - 172px - 28px) * .9667 + 14px)"></div></div></section>
    <div class="work has-panel">
      <section class="card"><div class="tabs"><button class="on">Steps<span class="n">8</span></button><button>Events<span class="n">6</span></button><button>Signals and queries<span class="n">3</span></button></div>
        <table><thead><tr><th>Step</th><th>Type</th><th>Status</th><th>Started</th><th class="r">Duration</th><th class="r">Tries</th></tr></thead><tbody>
        ${r.steps.map((s) => `<tr data-s="${s.name}" class="${s.name === sel.name ? 'sel' : ''}"><td><span class="nm">${s.name}</span></td><td class="dim">${s.type}</td><td>${st(s.k, s.status)}</td><td class="num dim">${s.start}</td><td class="r num">${s.dur}</td><td class="r num">${s.tries}</td></tr>`).join('')}
        </tbody></table></section>
      ${panel(sel.name, sel.k, sel.status, sel.name === r.selected.name ? `<div class="note" style="--c:var(--run)">${esc(r.selected.note)}</div>${kv(r.selected.facts)}<div><div class="dim" style="font-size:12px;margin-bottom:6px">Last error</div><div class="err">${esc(r.selected.error)}</div></div><div class="acts-col"><button class="btn sm">${I('copy', 13)} Copy error</button></div>` : `<div class="note">${esc(sel.type)} · ${esc(sel.status)}. Nothing to show yet.</div>`)}
    </div>`;
  }

  /* ---------- Asset detail ---------- */
  function lineage() {
    const L = D.asset.lineage, cx = [0, 225, 450, 690], w = 192, h = 40, y = (i) => 40 + i * 58, cyM = 40 + 1.5 * 58;
    const col = (k) => `var(--${k === 'ok' ? 'ok' : k})`;
    let e = '', n = '';
    const node = (x, yy, t, s, k, sel) => `<g><rect class="ln ${sel ? 'sel' : ''}" x="${x}" y="${yy}" width="${w}" height="${h}" rx="7"/><circle cx="${x + 12}" cy="${yy + 14}" r="3.500" fill="${col(k)}"/><text class="lt" x="${x + 22}" y="${yy + 18}">${esc(t.length > 27 ? t.slice(0, 26) + '…' : t)}</text><text class="ls" x="${x + 22}" y="${yy + 31}">${esc(s)}</text></g>`;
    L.forEach((r, i) => {
      const yy = y(i);
      e += `<path class="le" d="M${cx[0] + w},${yy + 20} H${cx[1]}"/><path class="le" d="M${cx[1] + w},${yy + 20} H${cx[2]}"/><path class="le" d="M${cx[2] + w},${yy + 20} C${cx[2] + w + 40},${yy + 20} ${cx[3] - 40},${cyM + 20} ${cx[3]},${cyM + 20}"/>`;
      n += node(cx[0], yy, r.src, r.job, r.k) + node(cx[1], yy, r.raw.replace('RAW.', 'RAW.'), 'as loaded', r.k === 'fail' ? 'ok' : r.k) + node(cx[2], yy, r.clean, r.k === 'fail' ? 'check failed' : 'same columns, typed', r.k === 'run' ? 'idle' : r.k);
    });
    n += node(cx[3], cyM, 'CUSTOMER_360', 'joins 4 CLEAN tables', 'run', true);
    const heads = ['Source', 'RAW', 'CLEAN', 'SEMANTIC'].map((t, i) => `<text class="lh" x="${cx[i]}" y="18">${t}</text>`).join('');
    return `<div class="lin"><svg viewBox="0 0 890 290" role="img" aria-label="Lineage from four sources to CUSTOMER_360">${heads}${e}${n}</svg></div>`;
  }
  function asset() {
    const a = D.asset, t = S.tab;
    const tabs = [['lin', 'Lineage'], ['parts', 'Partitions', 90], ['checks', 'Checks', 3], ['cols', 'Columns', 24]];
    let body = '';
    if (t === 'lin') body = lineage();
    if (t === 'parts') body = `<div class="parts">${Array.from({ length: 90 }, (_, i) => `<i style="--c:var(--${a.partKind(i)})" title="Day ${i + 1}: ${a.partKind(i)}"></i>`).join('')}</div><div class="legend">${[['ok', 'Built 37'], ['run', 'Running 4'], ['fail', 'Failed 2'], ['idle', 'Missing 47']].map(([k, l]) => st(k, l)).join('')}</div>`;
    if (t === 'checks') body = `<table><tbody>${a.checks.map((c) => `<tr><td><span class="nm">${c.name}</span><div class="m">${esc(c.meta)}</div></td><td class="r">${st(c.k, c.status)}</td></tr>`).join('')}</tbody></table>`;
    if (t === 'cols') body = `<table><thead><tr><th>Column</th><th>Type</th><th>Governance</th></tr></thead><tbody>${a.columns.map(([n, ty, g]) => `<tr><td><span class="nm">${n}</span></td><td class="dim">${ty}</td><td class="dim">${g}</td></tr>`).join('')}</tbody></table>`;
    return head(`<span class="mono" style="font-size:17px">${a.name}</span>`, a.sub, `<button class="btn pri">Materialize</button>`, `<a href="#asset">Assets</a> / ${a.name.split('.')[0]}`) + `
    <section class="facts">${[['Status', a.status], ['Rows', a.rows], ['Last built', a.built], ['Owner', a.owner], ['Freshness', a.freshness]].map(([l, v], i) => `<div><div class="l">${l}</div><div class="v ${i === 0 ? '' : 'num'}">${i === 0 ? st(a.k, v) : esc(v)}</div></div>`).join('')}</section>
    <section class="card"><div class="tabs">${tabs.map(([k, l, n]) => `<button data-t="${k}" class="${t === k ? 'on' : ''}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>${body}</section>`;
  }

  const stub = (t) => head(t, 'Not part of this exploration. The coded UI has this screen.') ;
  const VIEWS = { overview, jobs, run, asset };

  function render() {
    const route = (location.hash || '#overview').slice(1);
    S.route = VIEWS[route] ? route : (route === 'runs' ? 'run' : route);
    const v = VIEWS[S.route];
    document.getElementById('app').innerHTML = shell(v ? v() : stub(S.route[0].toUpperCase() + S.route.slice(1)));
    bind();
  }
  function bind() {
    const $ = (s) => [...document.querySelectorAll(s)];
    $('#theme')[0].onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; render(); };
    $('[data-close]').forEach((b) => b.onclick = () => { S.sel[S.route] = null; render(); });
    if (S.route === 'overview') $('tbody tr').forEach((r) => r.onclick = () => { S.sel.overview = +r.dataset.i; render(); });
    if (S.route === 'jobs') {
      $('tbody tr[data-n]').forEach((r) => r.onclick = () => { S.sel.jobs = r.dataset.n; render(); });
      $('[data-f]').forEach((b) => b.onclick = () => { S.jobFilter = b.dataset.f; render(); });
      const q = $('#jq')[0]; q.oninput = () => { S.q = q.value; const p = q.selectionStart; render(); const n = $('#jq')[0]; n.focus(); n.setSelectionRange(p, p); };
    }
    if (S.route === 'run') $('[data-s]').forEach((r) => r.onclick = () => { S.sel.run = r.dataset.s; render(); });
    if (S.route === 'asset') $('[data-t]').forEach((b) => b.onclick = () => { S.tab = b.dataset.t; render(); });
  }
  addEventListener('hashchange', render);
  render();
})();
