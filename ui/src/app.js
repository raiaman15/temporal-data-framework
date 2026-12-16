/* Data UI prototype for the Temporal data framework.
   Plain JavaScript, no framework and no third-party runtime code. */
(function () {
  const D = window.TDF_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Icons (drawn for this project) ----------
  const P = {
    home: 'M3 11.5 12 4l9 7.5M5 10v10h14V10',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    graph: 'M6 6m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M18 6m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M12 18m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M7.8 7.6 10.6 16M16.2 7.6 13.4 16',
    play: 'M7 5v14l11-7z',
    rewind: 'M11 19 3 12l8-7v14zM21 19l-8-7 8-7v14z',
    bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
    shield: 'M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z M9 12l2 2 4-4',
    swap: 'M7 7h13l-3-3M17 17H4l3 3',
    ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    x: 'M6 6l12 12M18 6 6 18',
    check: 'M5 12l5 5L20 7',
    pause: 'M8 5v14M16 5v14',
    refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
    filter: 'M4 5h16l-6 8v6l-4-2v-4z',
    plus: 'M12 5v14M5 12h14',
    zoomIn: 'M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-3.5-3.5M11 8v6M8 11h6',
    zoomOut: 'M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-3.5-3.5M8 11h6',
    fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    db: 'M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    code: 'M8 8l-4 4 4 4M16 8l4 4-4 4',
    clock: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 8v4l3 2',
  };
  const icon = (n, cls = 'h-4 w-4') => `<svg viewBox="0 0 24 24" class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`;

  // ---------- Formatting ----------
  const ago = (mins) => mins < 1 ? 'just now' : mins < 60 ? `${Math.round(mins)} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} d ago`;
  const minsSince = (d) => (D.NOW - d) / 60000;
  const dur = (s) => s == null ? '–' : s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  const num = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);

  const TONE = {
    healthy: ['bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', 'bg-emerald-500', '#10b981'],
    completed: ['bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', 'bg-emerald-500', '#10b981'],
    passed: ['bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', 'bg-emerald-500', '#10b981'],
    match: ['bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', 'bg-emerald-500', '#10b981'],
    materialized: ['', 'bg-emerald-500', '#10b981'],
    running: ['bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300', 'bg-brand-500 pulse', '#3b6ef5'],
    failed: ['bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300', 'bg-red-500', '#ef4444'],
    mismatch: ['bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300', 'bg-red-500', '#ef4444'],
    stale: ['bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', 'bg-amber-500', '#f59e0b'],
    warning: ['bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', 'bg-amber-500', '#f59e0b'],
    paused: ['bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', 'bg-amber-500', '#f59e0b'],
    waiting: ['bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300', 'bg-sky-500', '#0ea5e9'],
    pending: ['bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300', 'bg-slate-400', '#94a3b8'],
    missing: ['', 'bg-slate-200 dark:bg-ink-700', '#cbd5e1'],
    canceled: ['bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300', 'bg-slate-400', '#94a3b8'],
  };
  const chip = (s, label) => `<span class="chip ${TONE[s]?.[0] || TONE.pending[0]}"><span class="h-1.5 w-1.5 rounded-full ${TONE[s]?.[1] || 'bg-slate-400'}"></span>${esc(label || s)}</span>`;
  const engineChip = (e) => e === 'temporal' ? '<span class="chip bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">Temporal</span>'
    : e === 'shadow' ? '<span class="chip bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">Shadow run</span>'
      : '<span class="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">Dagster</span>';
  const layerChip = (l) => `<span class="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">${l}</span>`;
  const assetLink = (k) => `<a href="#/asset/${esc(k)}" class="font-mono text-[13px] text-brand-700 hover:underline dark:text-brand-300">${esc(k)}</a>`;

  // ---------- Toasts ----------
  function toast(msg, tone = 'ok') {
    const t = document.createElement('div');
    const dot = tone === 'ok' ? 'bg-emerald-500' : tone === 'warn' ? 'bg-amber-500' : 'bg-brand-500';
    t.className = 'card flex items-start gap-3 p-3 text-sm shadow-lg transition-all duration-300 translate-y-2 opacity-0';
    t.innerHTML = `<span class="mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}"></span><div class="flex-1">${msg}</div>`;
    $('#toasts').appendChild(t);
    requestAnimationFrame(() => t.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => { t.classList.add('opacity-0'); setTimeout(() => t.remove(), 300); }, 3800);
  }

  // ---------- Drawer ----------
  function openDrawer(html) {
    $('#drawer').innerHTML = html;
    $('#drawer').classList.remove('translate-x-full');
    $('#drawerScrim').classList.remove('hidden');
  }
  function closeDrawer() {
    $('#drawer').classList.add('translate-x-full');
    $('#drawerScrim').classList.add('hidden');
  }

  // ---------- Navigation ----------
  const NAV = [
    ['Monitor', [['overview', 'Overview', 'home'], ['graph', 'Asset graph', 'graph'], ['assets', 'Assets', 'grid'], ['runs', 'Runs', 'play']]],
    ['Operate', [['backfills', 'Backfills', 'rewind'], ['automation', 'Automation', 'bolt'], ['checks', 'Checks', 'shield']]],
    ['Migrate', [['migration', 'Dagster migration', 'swap']]],
  ];
  function renderNav(route) {
    const failedRuns = D.runs.filter((r) => r.status === 'failed').length;
    const failedChecks = D.checks.filter((c) => c.result === 'failed').length;
    const badge = { runs: failedRuns, checks: failedChecks };
    $('#nav').innerHTML = NAV.map(([title, items]) => `
      <div>
        <div class="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">${title}</div>
        <div class="space-y-1">${items.map(([id, label, ic]) => `
          <a href="#/${id}" class="navlink ${route === id || (route === 'asset' && id === 'assets') ? 'active' : ''}">
            ${icon(ic, 'h-[18px] w-[18px]')}<span class="flex-1">${label}</span>
            ${badge[id] ? `<span class="rounded-full bg-red-100 px-1.5 text-[11px] font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">${badge[id]}</span>` : ''}
          </a>`).join('')}</div>
      </div>`).join('');
  }

  const pageHead = (title, sub, actions = '') => `
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 class="text-xl font-semibold text-slate-900 dark:text-white">${title}</h1>
      ${sub ? `<p class="mt-1 text-sm text-slate-500 dark:text-slate-400">${sub}</p>` : ''}</div>
      <div class="flex flex-wrap items-center gap-2">${actions}</div>
    </div>`;

  // ---------- Views ----------
  const views = {};

  // Overview
  views.overview = () => {
    const a = D.assets;
    const count = (s) => a.filter((x) => x.status === s).length;
    const runs24 = D.hourly.reduce((s, h) => s + h.ok + h.failed, 0);
    const fail24 = D.hourly.reduce((s, h) => s + h.failed, 0);
    const attention = [
      ...D.checks.filter((c) => c.result === 'failed').map((c) => ({ tone: 'failed', title: `Blocking check failed on ${c.asset}`, text: c.detail, href: `#/asset/${c.asset}` })),
      ...a.filter((x) => x.status === 'stale').map((x) => ({ tone: 'stale', title: `${x.key} is past its freshness target`, text: `Last updated ${ago(x.lastMins)}. Target is ${x.slaMins / 60} h.`, href: `#/asset/${x.key}` })),
      ...D.backfills.filter((b) => b.status === 'paused').map((b) => ({ tone: 'paused', title: `Backfill ${b.id} is paused`, text: `${b.done} of ${b.total} partitions done, ${b.failed} failed.`, href: '#/backfills' })),
    ];
    const kpi = (label, value, foot, tone) => `
      <div class="card p-5">
        <div class="text-sm text-slate-500 dark:text-slate-400">${label}</div>
        <div class="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">${value}</div>
        <div class="mt-2 text-xs ${tone || 'text-slate-500'}">${foot}</div>
      </div>`;
    const mig = D.migration; const onT = mig.filter((m) => m.stage === 'temporal').length; const sh = mig.filter((m) => m.stage === 'shadow').length;
    return pageHead('Overview', 'Health of every data asset and the runs behind them.', `<a href="#/backfills/new" class="btn-ghost">${icon('rewind')}New backfill</a><a href="#/graph" class="btn-primary">${icon('graph')}Open asset graph</a>`) + `
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        ${kpi('Healthy assets', `${count('healthy') + count('running') + count('waiting')}<span class="text-lg text-slate-400">/${a.length}</span>`, `${count('failed')} failed · ${count('stale')} stale`, 'text-red-600 dark:text-red-400')}
        ${kpi('Runs in last 24 h', runs24, `${fail24} failed (${(fail24 / runs24 * 100).toFixed(1)}%)`)}
        ${kpi('Blocking checks', `${D.checks.filter((c) => c.blocking && c.result === 'passed').length}<span class="text-lg text-slate-400">/${D.checks.filter((c) => c.blocking).length}</span>`, `${D.checks.filter((c) => c.result === 'failed').length} failing, downstream held`, 'text-red-600 dark:text-red-400')}
        ${kpi('Moved off Dagster', `${onT}<span class="text-lg text-slate-400">/60</span>`, `${sh} more in shadow runs`, 'text-sky-600 dark:text-sky-400')}
      </div>
      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <div class="card p-5 xl:col-span-2">
          <div class="mb-4 flex items-center justify-between"><div><div class="font-semibold text-slate-900 dark:text-white">Runs per hour</div><div class="text-xs text-slate-500">Last 24 hours, all task queues</div></div>
            <div class="flex items-center gap-4 text-xs text-slate-500"><span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-sm bg-brand-500"></span>Completed</span><span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-sm bg-red-500"></span>Failed</span></div></div>
          ${barChart(D.hourly)}
        </div>
        <div class="card p-5">
          <div class="mb-4 font-semibold text-slate-900 dark:text-white">Needs attention</div>
          <div class="space-y-3">${attention.map((x) => `
            <a href="${x.href}" class="block rounded-xl border border-slate-200 p-3 hover:border-brand-300 hover:bg-brand-50/40 dark:border-ink-700 dark:hover:border-brand-700 dark:hover:bg-brand-500/5">
              <div class="flex items-center gap-2">${chip(x.tone, x.tone)}<span class="text-sm font-medium text-slate-800 dark:text-slate-100">${esc(x.title)}</span></div>
              <div class="mt-1 text-xs text-slate-500">${esc(x.text)}</div></a>`).join('')}</div>
        </div>
      </div>
      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <div class="card overflow-hidden xl:col-span-2">
          <div class="flex items-center justify-between p-5 pb-3"><div class="font-semibold text-slate-900 dark:text-white">Recent runs</div><a href="#/runs" class="text-sm text-brand-700 hover:underline dark:text-brand-300">View all</a></div>
          ${runsTable(D.runs.slice(0, 6), true)}
        </div>
        <div class="card p-5">
          <div class="mb-4 font-semibold text-slate-900 dark:text-white">Assets by layer</div>
          ${['source', 'clean', 'semantic'].map((l) => { const xs = a.filter((x) => x.layer === l); return `
            <div class="mb-4"><div class="mb-1.5 flex justify-between text-sm"><span class="capitalize">${l}</span><span class="text-slate-500">${xs.length}</span></div>
            <div class="flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800">${xs.map((x) => `<div title="${esc(x.key)}: ${x.status}" class="${TONE[x.status][1].replace(' pulse', '')} border-r-2 border-white dark:border-ink-900" style="width:${100 / xs.length}%"></div>`).join('')}</div></div>`; }).join('')}
          <div class="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">${['healthy', 'running', 'waiting', 'stale', 'failed'].map((s) => `<span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full ${TONE[s][1].replace(' pulse', '')}"></span>${s}</span>`).join('')}</div>
        </div>
      </div>`;
  };

  function barChart(data) {
    const W = 720, H = 200, pad = 28, bw = (W - pad) / data.length;
    const max = Math.max(...data.map((d) => d.ok + d.failed)) * 1.1;
    const y = (v) => H - 20 - (v / max) * (H - 30);
    const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => { const v = Math.round(max * f); return `<line x1="${pad}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="stroke-slate-100 dark:stroke-ink-700"/><text x="0" y="${y(v) + 4}" class="fill-slate-400 text-[10px]">${v}</text>`; }).join('');
    const bars = data.map((d, i) => {
      const x = pad + i * bw + 3, w = bw - 6;
      return `<g><title>${String(d.hour).padStart(2, '0')}:00 · ${d.ok} completed, ${d.failed} failed</title>
        <rect x="${x}" y="${y(d.ok)}" width="${w}" height="${H - 20 - y(d.ok)}" rx="3" class="fill-brand-500/85 hover:fill-brand-600"/>
        ${d.failed ? `<rect x="${x}" y="${y(d.ok + d.failed)}" width="${w}" height="${y(d.ok) - y(d.ok + d.failed) - 1}" rx="2" class="fill-red-500"/>` : ''}
        ${i % 3 === 0 ? `<text x="${x + w / 2}" y="${H - 4}" text-anchor="middle" class="fill-slate-400 text-[10px]">${String(d.hour).padStart(2, '0')}h</text>` : ''}</g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="h-52 w-full" role="img" aria-label="Runs per hour">${grid}${bars}</svg>`;
  }

  function runsTable(rows, compact) {
    return `<div class="overflow-x-auto"><table class="w-full">
      <thead class="border-y border-slate-200 bg-slate-50/60 dark:border-ink-700 dark:bg-ink-800/40"><tr>
        <th class="th">Workflow</th><th class="th">Status</th><th class="th">Trigger</th>${compact ? '' : '<th class="th">Queue</th><th class="th">Priority</th>'}<th class="th">Started</th><th class="th">Duration</th></tr></thead>
      <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${rows.map((r) => `
        <tr class="cursor-pointer hover:bg-slate-50 dark:hover:bg-ink-800/50" data-run="${esc(r.id)}|${esc(r.runId)}">
          <td class="td"><div class="font-mono text-[13px] text-slate-800 dark:text-slate-100">${esc(r.id)}</div><div class="text-xs text-slate-400">run ${esc(r.runId)}${r.attempts > 1 ? ` · ${r.attempts} attempts` : ''}</div></td>
          <td class="td">${chip(r.status)}</td>
          <td class="td text-slate-600 dark:text-slate-300">${esc(r.trigger)}</td>
          ${compact ? '' : `<td class="td font-mono text-xs text-slate-500">${esc(r.queue)}</td><td class="td text-slate-500">${r.priority}</td>`}
          <td class="td text-slate-500">${ago(minsSince(r.startedAt))}</td>
          <td class="td text-slate-500">${r.status === 'running' ? '<span class="text-brand-600">running…</span>' : dur(r.durationSec)}</td>
        </tr>`).join('')}</tbody></table></div>`;
  }

  // Assets catalog
  const assetFilter = { q: '', layer: 'all', status: 'all', engine: 'all', sort: 'key' };
  views.assets = () => pageHead('Assets', `${D.assets.length} assets across ${new Set(D.assets.map((a) => a.group)).size} groups.`, `<a href="#/graph" class="btn-ghost">${icon('graph')}Graph view</a>`) + `
    <div class="card">
      <div class="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-ink-700">
        <div class="relative min-w-56 flex-1"><span class="absolute left-3 top-2.5 text-slate-400">${icon('filter')}</span><input id="aq" class="input pl-9" placeholder="Filter by name or group" value="${esc(assetFilter.q)}"></div>
        ${sel('al', 'Layer', ['all', 'source', 'clean', 'semantic'], assetFilter.layer)}
        ${sel('as', 'Status', ['all', 'healthy', 'running', 'waiting', 'stale', 'failed'], assetFilter.status)}
        ${sel('ae', 'Engine', ['all', 'temporal', 'shadow'], assetFilter.engine)}
      </div>
      <div id="assetRows"></div>
    </div>`;
  const sel = (id, label, opts, v) => `<label class="flex items-center gap-2 text-sm text-slate-500">${label}<select id="${id}" class="input w-auto py-1.5">${opts.map((o) => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  function renderAssetRows() {
    const f = assetFilter;
    let rows = D.assets.filter((a) => (!f.q || (a.key + a.group).includes(f.q.toLowerCase())) && (f.layer === 'all' || a.layer === f.layer) && (f.status === 'all' || a.status === f.status) && (f.engine === 'all' || a.engine === f.engine));
    const sorters = { key: (a, b) => a.key.localeCompare(b.key), fresh: (a, b) => a.lastMins - b.lastMins, rows: (a, b) => b.rows - a.rows };
    rows = rows.sort(sorters[f.sort]);
    const sortTh = (k, label) => `<th class="th"><button data-sort="${k}" class="inline-flex items-center gap-1 uppercase ${f.sort === k ? 'text-brand-700 dark:text-brand-300' : ''}">${label}${f.sort === k ? ' ↓' : ''}</button></th>`;
    $('#assetRows').innerHTML = rows.length ? `<div class="overflow-x-auto"><table class="w-full">
      <thead class="bg-slate-50/60 dark:bg-ink-800/40"><tr>${sortTh('key', 'Asset')}<th class="th">Status</th><th class="th">Layer</th><th class="th">Automation</th>${sortTh('fresh', 'Last updated')}${sortTh('rows', 'Rows')}<th class="th">Checks</th><th class="th">Engine</th></tr></thead>
      <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${rows.map((a) => {
        const cs = D.checks.filter((c) => c.asset === a.key); const bad = cs.filter((c) => c.result === 'failed' || c.result === 'warning').length;
        return `<tr class="hover:bg-slate-50 dark:hover:bg-ink-800/50">
          <td class="td">${assetLink(a.key)}<div class="text-xs text-slate-400">${esc(a.group)} · ${esc(a.kind)}</div></td>
          <td class="td">${chip(a.status)}</td><td class="td">${layerChip(a.layer)}</td>
          <td class="td text-slate-600 dark:text-slate-300">${a.automation === 'eager' ? `${icon('bolt', 'inline h-3.5 w-3.5 text-amber-500')} eager` : esc(a.schedule)}</td>
          <td class="td ${a.lastMins > a.slaMins ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}">${ago(a.lastMins)}</td>
          <td class="td text-slate-500">${num(a.rows)}</td>
          <td class="td">${bad ? `<span class="text-amber-600 dark:text-amber-400">${cs.length - bad}/${cs.length} ok</span>` : `<span class="text-slate-500">${cs.length}/${cs.length} ok</span>`}</td>
          <td class="td">${engineChip(a.engine)}</td></tr>`;
      }).join('')}</tbody></table></div>`
      : `<div class="p-12 text-center text-sm text-slate-500">No assets match these filters. <button id="clearF" class="text-brand-700 hover:underline dark:text-brand-300">Clear filters</button></div>`;
  }

  // Asset graph
  const graphState = { sel: null, group: 'all', scale: 1, tx: 0, ty: 0 };
  views.graph = () => pageHead('Asset graph', 'Click an asset to trace what feeds it and what it feeds. Drag to pan, scroll to zoom.',
    `${sel('gg', 'Group', ['all', ...new Set(D.assets.map((a) => a.group))], graphState.group)}`) + `
    <div class="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div class="card relative overflow-hidden">
        <div class="absolute left-4 top-4 z-10 flex gap-2 text-xs">${['source', 'clean', 'semantic'].map((l) => `<span class="chip bg-white/90 text-slate-600 shadow-sm dark:bg-ink-800/90 dark:text-slate-300">${l}</span>`).join('')}</div>
        <div class="absolute right-4 top-4 z-10 flex flex-col gap-1">
          <button data-zoom="in" class="btn-ghost px-2" aria-label="Zoom in">${icon('zoomIn')}</button>
          <button data-zoom="out" class="btn-ghost px-2" aria-label="Zoom out">${icon('zoomOut')}</button>
          <button data-zoom="fit" class="btn-ghost px-2" aria-label="Fit">${icon('fit')}</button>
        </div>
        <svg id="graph" viewBox="0 0 990 640" preserveAspectRatio="xMidYMid meet" class="h-[620px] w-full cursor-grab select-none bg-[radial-gradient(circle,#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] dark:bg-[radial-gradient(circle,#263049_1px,transparent_1px)]"></svg>
        <div class="absolute bottom-4 left-4 flex flex-wrap gap-3 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-500 shadow-sm dark:bg-ink-800/90">${['healthy', 'running', 'waiting', 'stale', 'failed'].map((s) => `<span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full ${TONE[s][1]}"></span>${s}</span>`).join('')}</div>
      </div>
      <div id="graphPanel" class="card p-5"></div>
    </div>`;

  const NODE_W = 230, NODE_H = 66;
  function layout() {
    const cols = { source: 0, clean: 1, semantic: 2 };
    const pos = {};
    ['source', 'clean', 'semantic'].forEach((l) => {
      const xs = D.assets.filter((a) => a.layer === l);
      const gap = l === 'semantic' ? 150 : 96;
      const total = (xs.length - 1) * gap;
      xs.forEach((a, i) => { pos[a.key] = { x: 40 + cols[l] * 340, y: 310 - total / 2 + i * gap }; });
    });
    return pos;
  }
  function lineage(key) {
    const up = new Set(), down = new Set();
    const goUp = (k) => D.byKey[k].deps.forEach((p) => { if (!up.has(p)) { up.add(p); goUp(p); } });
    const goDown = (k) => D.byKey[k].children.forEach((c) => { if (!down.has(c)) { down.add(c); goDown(c); } });
    goUp(key); goDown(key);
    return { up, down };
  }
  function drawGraph() {
    const svg = $('#graph'); if (!svg) return;
    const pos = layout();
    const g = graphState;
    const lin = g.sel ? lineage(g.sel) : null;
    const on = (k) => (g.group === 'all' || D.byKey[k].group === g.group) && (!lin || k === g.sel || lin.up.has(k) || lin.down.has(k));
    const edges = D.assets.flatMap((a) => a.deps.map((p) => {
      const s = pos[p], t = pos[a.key];
      const x1 = s.x + NODE_W, y1 = s.y + NODE_H / 2, x2 = t.x, y2 = t.y + NODE_H / 2, mx = (x1 + x2) / 2;
      const active = on(p) && on(a.key);
      const hot = lin && active;
      return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 6},${y2}" class="graph-edge ${active ? '' : 'dim'} ${hot ? 'stroke-brand-500' : 'stroke-slate-300 dark:stroke-slate-600'}" marker-end="url(#${hot ? 'arrHot' : 'arr'})"/>`;
    })).join('');
    const nodes = D.assets.map((a) => {
      const p = pos[a.key]; const c = TONE[a.status][2]; const selected = g.sel === a.key;
      return `<g class="graph-node ${on(a.key) ? '' : 'dim'}" data-node="${a.key}" transform="translate(${p.x},${p.y})">
        <rect width="${NODE_W}" height="${NODE_H}" rx="12" class="fill-white dark:fill-ink-900 ${selected ? 'stroke-brand-500' : 'stroke-slate-200 dark:stroke-ink-700'}" stroke-width="${selected ? 2.5 : 1.2}"/>
        <rect x="0" y="0" width="5" height="${NODE_H}" rx="2.5" fill="${c}"/>
        <circle cx="${NODE_W - 16}" cy="18" r="4.5" fill="${c}" class="${a.status === 'running' ? 'pulse' : ''}"/>
        <text x="18" y="26" class="fill-slate-800 font-mono text-[12.5px] font-medium dark:fill-slate-100">${a.key}</text>
        <text x="18" y="47" class="fill-slate-400 text-[11px]">${a.layer} · ${a.automation === 'eager' ? '⚡ eager' : 'scheduled'} · ${ago(a.lastMins)}</text>
        ${a.engine === 'shadow' ? `<text x="${NODE_W - 16}" y="50" text-anchor="end" class="fill-sky-500 text-[10px] font-medium">SHADOW</text>` : ''}
      </g>`;
    }).join('');
    svg.innerHTML = `<defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="fill-slate-300 dark:fill-slate-600"/></marker>
        <marker id="arrHot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="fill-brand-500"/></marker></defs>
      <g id="vp" transform="translate(${g.tx},${g.ty}) scale(${g.scale})">${edges}${nodes}</g>`;
    renderGraphPanel();
  }
  function renderGraphPanel() {
    const el = $('#graphPanel'); if (!el) return;
    const k = graphState.sel;
    if (!k) {
      const st = (s) => D.assets.filter((a) => a.status === s);
      el.innerHTML = `<div class="font-semibold text-slate-900 dark:text-white">Select an asset</div>
        <p class="mt-1 text-sm text-slate-500">Its parents and children light up, and its details show here.</p>
        <div class="mt-5 space-y-2">${['failed', 'stale', 'waiting', 'running'].flatMap((s) => st(s).map((a) => `<button data-pick="${a.key}" class="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left hover:border-brand-300 dark:border-ink-700"><span class="font-mono text-xs">${a.key}</span>${chip(s)}</button>`)).join('')}</div>`;
      return;
    }
    const a = D.byKey[k]; const lin = lineage(k);
    const cs = D.checks.filter((c) => c.asset === k);
    el.innerHTML = `<div class="flex items-start justify-between gap-2"><div><div class="font-mono text-sm font-semibold text-slate-900 dark:text-white">${a.key}</div><div class="mt-1 flex gap-1.5">${chip(a.status)}${engineChip(a.engine)}</div></div>
        <button data-pick="" class="text-slate-400 hover:text-slate-700" aria-label="Clear selection">${icon('x')}</button></div>
      <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">${esc(a.description)}</p>
      <dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt class="text-xs text-slate-400">Last updated</dt><dd>${ago(a.lastMins)}</dd></div>
        <div><dt class="text-xs text-slate-400">Freshness target</dt><dd>${a.slaMins / 60} h</dd></div>
        <div><dt class="text-xs text-slate-400">Upstream</dt><dd>${lin.up.size} assets</dd></div>
        <div><dt class="text-xs text-slate-400">Downstream</dt><dd>${lin.down.size} assets</dd></div>
      </dl>
      <div class="mt-4 text-xs font-medium text-slate-500">Checks</div>
      <div class="mt-2 space-y-1.5">${cs.map((c) => `<div class="flex items-center justify-between text-sm"><span class="font-mono text-xs">${c.name}${c.blocking ? ' <span class="text-[10px] text-slate-400">blocking</span>' : ''}</span>${chip(c.result)}</div>`).join('')}</div>
      <div class="mt-5 flex flex-wrap gap-2">
        <a href="#/asset/${k}" class="btn-primary">Open asset</a>
        <button data-act="materialize" data-asset="${k}" class="btn-ghost">${icon('play')}Run now</button>
      </div>`;
  }

  // Asset detail
  let assetTab = 'partitions'; let partSel = null;
  views.asset = (key) => {
    const a = D.byKey[key];
    if (!a) return pageHead('Asset not found', `There is no asset called ${esc(key)}.`);
    const tabs = [['partitions', 'Partitions'], ['checks', 'Checks'], ['runs', 'Runs'], ['lineage', 'Lineage'], ['definition', 'Definition']];
    return `<nav class="mb-3 text-sm text-slate-500"><a href="#/assets" class="hover:underline">Assets</a> / <span class="text-slate-700 dark:text-slate-300">${esc(a.group)}</span></nav>` +
      pageHead(`<span class="font-mono">${esc(a.key)}</span>`, esc(a.description),
        `<button data-act="materialize" data-asset="${a.key}" class="btn-primary">${icon('play')}Run latest partition</button>
         <a href="#/backfills/new?asset=${a.key}" class="btn-ghost">${icon('rewind')}Backfill</a>
         <button data-act="ext" data-target="Temporal Web UI" class="btn-ghost">${icon('ext')}Temporal</button>
         <button data-act="ext" data-target="OpenMetadata" class="btn-ghost">${icon('ext')}Catalog</button>`) + `
      <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        ${[['Status', chip(a.status)], ['Last updated', ago(a.lastMins)], ['Freshness target', `${a.slaMins / 60} h`], ['Rows (latest)', num(a.rows)], ['Automation', a.automation === 'eager' ? 'Eager, on parent update' : esc(a.schedule)]]
          .map(([l, v]) => `<div class="card p-4"><div class="text-xs text-slate-500">${l}</div><div class="mt-1.5 text-sm font-medium text-slate-900 dark:text-white">${v}</div></div>`).join('')}
      </div>
      <div class="mb-5 flex gap-6 border-b border-slate-200 dark:border-ink-700">${tabs.map(([id, l]) => `<button data-tab="${id}" class="tab ${assetTab === id ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div id="tabBody">${assetTabBody(a)}</div>`;
  };
  function assetTabBody(a) {
    if (assetTab === 'partitions') {
      const days = D.partitions[a.key];
      const counts = days.reduce((m, d) => (m[d.status] = (m[d.status] || 0) + 1, m), {});
      const inSel = (i) => partSel && i >= Math.min(partSel[0], partSel[1]) && i <= Math.max(partSel[0], partSel[1]);
      const selCount = partSel ? Math.abs(partSel[1] - partSel[0]) + 1 : 0;
      return `<div class="card p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><div class="font-semibold text-slate-900 dark:text-white">Daily partitions, last 60 days</div><div class="text-xs text-slate-500">Click a day, then Shift-click another to pick a range.</div></div>
          <div class="flex flex-wrap gap-3 text-xs text-slate-500">${['materialized', 'running', 'failed', 'missing'].map((s) => `<span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm ${TONE[s][1].replace(' pulse', '')}"></span>${s} ${counts[s] || 0}</span>`).join('')}</div>
        </div>
        <div class="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(20,minmax(0,1fr))] xl:grid-cols-[repeat(30,minmax(0,1fr))]">
          ${days.map((d, i) => `<button data-part="${i}" title="${d.date}: ${d.status}" class="aspect-square rounded-md ${TONE[d.status][1]} ${inSel(i) ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-ink-900' : 'hover:ring-2 hover:ring-slate-300 dark:hover:ring-ink-700'}"></button>`).join('')}
        </div>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-ink-800">
          ${partSel ? `<span><b>${selCount}</b> partition${selCount > 1 ? 's' : ''} selected: ${days[Math.min(...partSel)].date} to ${days[Math.max(...partSel)].date}</span>
            <span class="flex gap-2"><button data-act="clearSel" class="btn-ghost py-1.5">Clear</button><a href="#/backfills/new?asset=${a.key}&from=${days[Math.min(...partSel)].date}&to=${days[Math.max(...partSel)].date}" class="btn-primary py-1.5">${icon('rewind')}Backfill selected</a></span>`
            : `<span class="text-slate-500">${counts.missing || 0} missing and ${counts.failed || 0} failed partitions.</span><button data-act="selectGaps" data-asset="${a.key}" class="btn-ghost py-1.5">Select all gaps</button>`}
        </div></div>`;
    }
    if (assetTab === 'checks') {
      const cs = D.checks.filter((c) => c.asset === a.key);
      return `<div class="card overflow-hidden"><table class="w-full"><thead class="bg-slate-50/60 dark:bg-ink-800/40"><tr><th class="th">Check</th><th class="th">Type</th><th class="th">Result</th><th class="th">Detail</th><th class="th">Last run</th></tr></thead>
        <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${cs.map((c) => `<tr><td class="td font-mono text-[13px]">${c.name}</td><td class="td">${c.blocking ? '<span class="chip bg-slate-900 text-white dark:bg-white dark:text-ink-900">blocking</span>' : '<span class="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">warn only</span>'}</td><td class="td">${chip(c.result)}</td><td class="td text-slate-500">${esc(c.detail) || '–'}</td><td class="td text-slate-500">${ago(c.lastMins)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (assetTab === 'runs') {
      const rs = D.runs.filter((r) => r.asset === a.key);
      return `<div class="card overflow-hidden">${rs.length ? runsTable(rs) : '<div class="p-10 text-center text-sm text-slate-500">No runs in the sample window.</div>'}</div>`;
    }
    if (assetTab === 'lineage') {
      const lin = lineage(a.key);
      const col = (title, keys) => `<div class="card p-4"><div class="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">${title}</div>${keys.length ? keys.map((k) => `<div class="mb-2 flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-ink-700">${assetLink(k)}${chip(D.byKey[k].status)}</div>`).join('') : '<div class="text-sm text-slate-400">None</div>'}</div>`;
      return `<div class="grid gap-4 md:grid-cols-3">${col('Upstream', [...lin.up])}${col('This asset', [a.key])}${col('Downstream', [...lin.down])}</div>
        <p class="mt-3 text-xs text-slate-500">Every run also sends OpenLineage events, so the catalog shows the same graph down to columns.</p>`;
    }
    const code = a.kind === 'python'
      ? `@asset(\n    key="${a.key}",\n    partitions=DailyPartitions(start="2024-01-01"),\n    schedule="${a.schedule}",\n    task_queue="${a.queue}",\n    checks=[row_count_not_zero, schema_matches_contract(blocking=True)],\n    freshness=hours(${a.slaMins / 60}),\n)\nasync def ${a.key}(ctx: AssetContext) -> Materialization:\n    path = await ctx.activity(extract_to_s3, ctx.partition)\n    return await ctx.activity(copy_and_merge, path, table="${a.key}")`
      : `# models/${a.layer}/${a.key}.sql is built by dbt\ndbt_assets(\n    manifest="target/manifest.json",\n    select="${a.key}",\n    automation=Eager(debounce=seconds(120)),\n    task_queue="dbt",\n    query_tag="{workflow_id}",\n)`;
    return `<div class="card overflow-hidden"><div class="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 text-xs text-slate-500 dark:border-ink-700"><span>${icon('code', 'inline h-4 w-4')} Asset definition (illustrative API)</span><button data-act="copy" class="hover:text-slate-800">Copy</button></div>
      <pre class="overflow-x-auto bg-slate-950 p-5 font-mono text-[13px] leading-6 text-slate-200">${esc(code)}</pre></div>`;
  }

  // Runs
  const runFilter = { status: 'all', trigger: 'all', q: '' };
  views.runs = () => pageHead('Runs', 'Every run is a Temporal workflow. Click one to see its steps.', `<button data-act="rerunFailed" class="btn-ghost">${icon('refresh')}Rerun failed</button>`) + `
    <div class="card">
      <div class="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-ink-700">
        <div class="relative min-w-56 flex-1"><span class="absolute left-3 top-2.5 text-slate-400">${icon('filter')}</span><input id="rq" class="input pl-9" placeholder="Filter by workflow ID or asset" value="${esc(runFilter.q)}"></div>
        <div class="flex rounded-lg border border-slate-200 p-0.5 dark:border-ink-700">${['all', 'running', 'completed', 'failed'].map((s) => `<button data-rs="${s}" class="rounded-md px-3 py-1.5 text-sm ${runFilter.status === s ? 'bg-slate-900 text-white dark:bg-white dark:text-ink-900' : 'text-slate-600 dark:text-slate-300'}">${s}</button>`).join('')}</div>
        ${sel('rt', 'Trigger', ['all', 'schedule', 'eager', 'backfill', 'manual'], runFilter.trigger)}
      </div>
      <div id="runRows"></div>
    </div>`;
  function renderRunRows() {
    const f = runFilter;
    const rows = D.runs.filter((r) => (f.status === 'all' || r.status === f.status) && (f.trigger === 'all' || r.trigger === f.trigger) && (!f.q || r.id.includes(f.q)));
    $('#runRows').innerHTML = rows.length ? runsTable(rows) : '<div class="p-12 text-center text-sm text-slate-500">No runs match these filters.</div>';
  }
  function openRun(id, runId) {
    const r = D.runs.find((x) => x.id === id && x.runId === runId); if (!r) return;
    const a = D.byKey[r.asset]; const steps = D.activityPlan[a.layer];
    const total = r.durationSec || 300; let t = 0;
    const failIdx = r.status === 'failed' ? (a.layer === 'source' ? 3 : 2) : -1;
    const runIdx = r.status === 'running' ? 1 : -1;
    const bars = steps.map((s, i) => {
      const share = [0.35, 0.2, 0.25, 0.12, 0.08][i]; const w = share * 100; const left = t; t += w;
      let st = 'completed';
      if (failIdx >= 0) st = i < failIdx ? 'completed' : i === failIdx ? 'failed' : 'pending';
      if (runIdx >= 0) st = i < runIdx ? 'completed' : i === runIdx ? 'running' : 'pending';
      return `<div class="grid grid-cols-[150px_1fr_60px] items-center gap-3 text-xs">
        <span class="truncate font-mono text-slate-600 dark:text-slate-300">${s}</span>
        <div class="relative h-5 rounded bg-slate-100 dark:bg-ink-800"><div class="absolute inset-y-0 rounded ${st === 'pending' ? 'bg-slate-200 dark:bg-ink-700' : TONE[st][1]}" style="left:${left}%;width:${w}%"></div></div>
        <span class="text-right text-slate-500">${st === 'pending' ? '–' : st === 'running' ? '…' : dur(Math.round(total * share))}</span></div>`;
    }).join('');
    openDrawer(`<div class="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur dark:border-ink-700 dark:bg-ink-900/90">
        <div><div class="text-xs text-slate-500">Workflow</div><div class="font-mono text-sm font-semibold">${esc(r.id)}</div></div>
        <button data-close-drawer class="text-slate-400 hover:text-slate-700" aria-label="Close">${icon('x', 'h-5 w-5')}</button></div>
      <div class="space-y-5 p-5">
        <div class="flex flex-wrap gap-2">${chip(r.status)}<span class="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">${r.trigger}</span><span class="chip bg-slate-100 font-mono text-slate-600 dark:bg-ink-800 dark:text-slate-300">${r.queue}</span><span class="chip bg-slate-100 text-slate-600 dark:bg-ink-800 dark:text-slate-300">priority ${r.priority}</span></div>
        <dl class="grid grid-cols-2 gap-4 text-sm">
          <div><dt class="text-xs text-slate-400">Asset</dt><dd>${assetLink(r.asset)}</dd></div>
          <div><dt class="text-xs text-slate-400">Partition</dt><dd class="font-mono">${r.partition}</dd></div>
          <div><dt class="text-xs text-slate-400">Started</dt><dd>${ago(minsSince(r.startedAt))}</dd></div>
          <div><dt class="text-xs text-slate-400">Duration</dt><dd>${r.status === 'running' ? 'running' : dur(r.durationSec)}</dd></div>
          <div><dt class="text-xs text-slate-400">Run ID</dt><dd class="font-mono">${r.runId}</dd></div>
          <div><dt class="text-xs text-slate-400">Snowflake query tag</dt><dd class="truncate font-mono text-xs">${esc(r.id)}</dd></div>
        </dl>
        <div><div class="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">Steps</div><div class="space-y-2">${bars}</div></div>
        ${r.status === 'failed' ? `<div class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"><div class="font-medium">Failed after ${r.attempts} attempts</div><div class="mt-1 font-mono text-xs">${a.layer === 'source' ? 'CheckFailed: schema_matches_contract. Column lead_source_v2 is not in the contract.' : 'dbt test failed: unique_primary_key (3 duplicate rows)'}</div></div>` : ''}
        <div class="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-ink-700">
          ${r.status === 'running' ? `<button data-act="cancel" data-run="${esc(r.id)}" class="btn-danger">${icon('x')}Cancel</button>` : `<button data-act="rerun" data-run="${esc(r.id)}" class="btn-primary">${icon('refresh')}Rerun</button>`}
          <button data-act="ext" data-target="Temporal Web UI" class="btn-ghost">${icon('ext')}Open in Temporal</button>
        </div>
      </div>`);
  }

  // Backfills
  views.backfills = (arg, params) => {
    if (arg === 'new') return newBackfill(params);
    return pageHead('Backfills', 'Rebuild past partitions. Backfills run at lower priority so daily runs go first.', `<a href="#/backfills/new" class="btn-primary">${icon('plus')}New backfill</a>`) + `
      <div class="space-y-4">${D.backfills.map((b) => {
        const pct = Math.round((b.done / b.total) * 100);
        return `<div class="card p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div><div class="flex items-center gap-2"><span class="font-mono text-sm font-semibold">${b.id}</span>${chip(b.status)}</div>
              <div class="mt-1 text-sm text-slate-500">${b.assets.map(assetLink).join(', ')} · ${b.from} to ${b.to} · started by ${esc(b.by)} ${ago(b.startedMins)}</div></div>
            <div class="flex gap-2">${b.status === 'running' ? `<button data-act="pauseBf" data-bf="${b.id}" class="btn-ghost">${icon('pause')}Pause</button>` : b.status === 'paused' ? `<button data-act="resumeBf" data-bf="${b.id}" class="btn-ghost">${icon('play')}Resume</button>` : ''}
              ${b.failed ? `<button data-act="retryBf" data-bf="${b.id}" class="btn-ghost">${icon('refresh')}Retry ${b.failed} failed</button>` : ''}
              ${b.status !== 'completed' ? `<button data-act="cancelBf" data-bf="${b.id}" class="btn-danger">Cancel</button>` : ''}</div>
          </div>
          <div class="mt-4 flex items-center gap-4"><div class="flex h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800">
            <div class="bg-emerald-500" style="width:${pct}%"></div><div class="bg-red-500" style="width:${(b.failed / b.total) * 100}%"></div></div>
            <span class="w-40 text-right text-sm text-slate-500">${b.done}/${b.total} done${b.failed ? `, ${b.failed} failed` : ''}</span></div>
          <div class="mt-3 flex gap-5 text-xs text-slate-500"><span>Priority ${b.priority}</span><span>${b.parallel} partitions at once</span><span>Workflow <span class="font-mono">backfill/${b.id}</span></span></div>
        </div>`;
      }).join('')}</div>`;
  };
  function newBackfill(params) {
    const pre = params.get('asset');
    const from = params.get('from') || '2026-12-01', to = params.get('to') || '2026-12-15';
    return `<nav class="mb-3 text-sm text-slate-500"><a href="#/backfills" class="hover:underline">Backfills</a> / New</nav>` +
      pageHead('New backfill', 'Pick assets and dates. The preview shows exactly what will run before you launch.') + `
      <div class="grid gap-4 xl:grid-cols-[1fr_380px]">
        <form id="bfForm" class="card space-y-6 p-6">
          <div><span class="label">Assets</span>
            <div class="grid gap-2 sm:grid-cols-2">${D.assets.map((a) => `<label class="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/50 dark:border-ink-700 dark:has-[:checked]:bg-brand-500/10">
              <input type="checkbox" name="asset" value="${a.key}" ${a.key === pre ? 'checked' : ''} class="h-4 w-4 accent-brand-600"><span class="font-mono text-xs">${a.key}</span><span class="ml-auto text-[11px] text-slate-400">${a.layer}</span></label>`).join('')}</div>
            <label class="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" name="downstream" checked class="h-4 w-4 accent-brand-600"> Also rebuild everything downstream</label></div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div><label class="label" for="bfFrom">From</label><input id="bfFrom" name="from" type="date" class="input" value="${esc(from)}"></div>
            <div><label class="label" for="bfTo">To</label><input id="bfTo" name="to" type="date" class="input" value="${esc(to)}"></div></div>
          <div class="grid gap-4 sm:grid-cols-3">
            <div><label class="label" for="bfPri">Priority</label><select id="bfPri" name="priority" class="input"><option value="5">5, lowest</option><option value="4" selected>4, below daily runs</option><option value="3">3, same as daily</option></select></div>
            <div><label class="label" for="bfPar">Partitions at once</label><input id="bfPar" name="parallel" type="number" min="1" max="20" value="3" class="input"></div>
            <div><span class="label">Which partitions</span><select name="mode" class="input"><option value="gaps">Only missing or failed</option><option value="all">All in range</option></select></div></div>
          <div class="flex items-center justify-between border-t border-slate-200 pt-5 dark:border-ink-700">
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="dry" class="h-4 w-4 accent-brand-600"> Dry run only</label>
            <div class="flex gap-2"><a href="#/backfills" class="btn-ghost">Cancel</a><button type="submit" class="btn-primary">${icon('rewind')}Launch backfill</button></div></div>
        </form>
        <div class="card h-fit p-6 xl:sticky xl:top-24"><div class="font-semibold text-slate-900 dark:text-white">Preview</div><div id="bfPreview" class="mt-4"></div></div>
      </div>`;
  }
  function bfPreview() {
    const f = $('#bfForm'); if (!f) return null;
    const fd = new FormData(f);
    let keys = fd.getAll('asset');
    if (fd.get('downstream')) { const s = new Set(keys); keys.forEach((k) => lineage(k).down.forEach((d) => s.add(d))); keys = [...s]; }
    const fromD = new Date(fd.get('from')), toD = new Date(fd.get('to'));
    const days = Math.max(0, Math.round((toD - fromD) / 86400000) + 1);
    const gaps = fd.get('mode') === 'gaps';
    let parts = 0;
    keys.forEach((k) => { const ps = D.partitions[k].filter((p) => p.date >= fd.get('from') && p.date <= fd.get('to')); parts += gaps ? ps.filter((p) => p.status !== 'materialized').length + Math.max(0, days - ps.length) : days; });
    const par = Math.max(1, +fd.get('parallel') || 1);
    const waves = Math.ceil(parts / par);
    $('#bfPreview').innerHTML = !keys.length || !days ? '<p class="text-sm text-slate-500">Pick at least one asset and a valid date range.</p>' : `
      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-xl bg-slate-50 p-3 dark:bg-ink-800"><div class="text-xs text-slate-500">Assets</div><div class="text-2xl font-semibold">${keys.length}</div></div>
        <div class="rounded-xl bg-slate-50 p-3 dark:bg-ink-800"><div class="text-xs text-slate-500">Partition runs</div><div class="text-2xl font-semibold">${parts}</div></div></div>
      <ul class="mt-4 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
        <li>${days} day${days > 1 ? 's' : ''}, ${gaps ? 'only gaps' : 'every partition'}</li>
        <li>About ${waves} rounds of ${par} at a time</li>
        <li>Runs in dependency order, parents first</li>
        <li>Blocking checks still apply</li></ul>
      <div class="mt-4 max-h-48 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-ink-700">${keys.map((k) => `<div class="flex justify-between px-1 py-1 text-xs"><span class="font-mono">${k}</span><span class="text-slate-400">${D.byKey[k].layer}</span></div>`).join('')}</div>`;
    return { keys, parts, fd };
  }

  // Automation
  views.automation = () => {
    const eager = D.assets.filter((a) => a.automation === 'eager');
    const actTone = { started: 'completed', waiting: 'waiting', debouncing: 'running', skipped: 'stale' };
    return pageHead('Automation', 'Eager automation reruns a dbt model when its parents update. One long-running workflow makes these decisions.', `<button data-act="ext" data-target="Temporal Web UI" class="btn-ghost">${icon('ext')}Reconciler workflow</button>`) + `
      <div class="grid gap-4 xl:grid-cols-3">
        <div class="card p-5"><div class="text-sm text-slate-500">Reconciler</div><div class="mt-2 flex items-center gap-2 text-lg font-semibold">${chip('running', 'running')}</div>
          <dl class="mt-4 space-y-2 text-sm"><div class="flex justify-between"><dt class="text-slate-500">Workflow</dt><dd class="font-mono text-xs">asset-reconciler</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Debounce window</dt><dd>120 s</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Safety-net tick</dt><dd>every 15 min</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Restarts history</dt><dd>every 1,000 events</dd></div>
          <div class="flex justify-between"><dt class="text-slate-500">Graph source</dt><dd class="font-mono text-xs">manifest.json</dd></div></dl></div>
        <div class="card overflow-hidden xl:col-span-2"><div class="p-5 pb-3 font-semibold text-slate-900 dark:text-white">Decisions</div>
          <ul class="divide-y divide-slate-100 dark:divide-ink-800">${D.decisions.map((d) => `<li class="flex gap-4 px-5 py-3"><span class="w-16 shrink-0 text-xs text-slate-400">${ago(d.mins)}</span><div class="flex-1"><div class="flex items-center gap-2">${assetLink(d.asset)}${chip(actTone[d.action], d.action)}</div><div class="mt-1 text-sm text-slate-500">${esc(d.reason)}</div></div></li>`).join('')}</ul></div>
      </div>
      <div class="card mt-4 overflow-hidden"><div class="p-5 pb-3 font-semibold text-slate-900 dark:text-white">Eager assets</div>
        <table class="w-full"><thead class="bg-slate-50/60 dark:bg-ink-800/40"><tr><th class="th">Asset</th><th class="th">Parents</th><th class="th">Status</th><th class="th">Enabled</th></tr></thead>
        <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${eager.map((a) => `<tr><td class="td">${assetLink(a.key)}</td><td class="td text-xs text-slate-500">${a.deps.map((p) => `<span class="mr-1 font-mono">${p}</span>`).join('')}</td><td class="td">${chip(a.status)}</td>
          <td class="td"><button role="switch" aria-checked="true" data-act="toggleEager" data-asset="${a.key}" class="relative h-6 w-11 rounded-full bg-brand-600 transition aria-[checked=false]:bg-slate-300 dark:aria-[checked=false]:bg-ink-700"><span class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform translate-x-5"></span></button></td></tr>`).join('')}</tbody></table></div>`;
  };

  // Checks
  views.checks = () => {
    const order = { failed: 0, warning: 1, pending: 2, passed: 3 };
    const cs = [...D.checks].sort((a, b) => order[a.result] - order[b.result]);
    const c = (r) => D.checks.filter((x) => x.result === r).length;
    return pageHead('Checks', 'A failed blocking check stops downstream assets until it passes.') + `
      <div class="mb-4 grid gap-4 sm:grid-cols-4">${[['passed', c('passed')], ['warning', c('warning')], ['failed', c('failed')], ['pending', c('pending')]].map(([s, n]) => `<div class="card flex items-center justify-between p-4"><span class="text-sm capitalize text-slate-500">${s}</span><span class="text-2xl font-semibold">${n}</span></div>`).join('')}</div>
      <div class="card overflow-hidden"><div class="overflow-x-auto"><table class="w-full"><thead class="bg-slate-50/60 dark:bg-ink-800/40"><tr><th class="th">Check</th><th class="th">Asset</th><th class="th">Type</th><th class="th">Result</th><th class="th">Detail</th></tr></thead>
        <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${cs.map((x) => `<tr><td class="td font-mono text-[13px]">${x.name}</td><td class="td">${assetLink(x.asset)}</td><td class="td text-slate-500">${x.blocking ? 'blocking' : 'warn only'}</td><td class="td">${chip(x.result)}</td><td class="td text-sm text-slate-500">${esc(x.detail) || '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
  };

  // Migration
  const migFilter = { wave: 'all' };
  views.migration = () => {
    const m = D.migration; const n = (s) => m.filter((x) => x.stage === s).length;
    const waves = ['Pilot', 'Wave 1', 'Wave 2', 'Wave 3', 'Wave 4'];
    const rows = m.filter((x) => migFilter.wave === 'all' || x.wave === migFilter.wave);
    return pageHead('Dagster migration', 'Track each pipeline from Dagster to shadow runs to Temporal. A pipeline moves on after 10 matching shadow runs.') + `
      <div class="card p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3"><div class="font-semibold text-slate-900 dark:text-white">60 pipelines</div>
          <div class="flex gap-4 text-xs text-slate-500"><span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-violet-500"></span>On Temporal ${n('temporal')}</span><span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-sky-500"></span>Shadow ${n('shadow')}</span><span class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-slate-300"></span>On Dagster ${n('dagster')}</span></div></div>
        <div class="flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800"><div class="bg-violet-500" style="width:${n('temporal') / 60 * 100}%"></div><div class="bg-sky-500" style="width:${n('shadow') / 60 * 100}%"></div></div>
        <div class="mt-5 grid gap-3 sm:grid-cols-5">${waves.map((w) => { const xs = m.filter((x) => x.wave === w); const done = xs.filter((x) => x.stage === 'temporal').length; return `
          <button data-wave="${w}" class="rounded-xl border p-3 text-left ${migFilter.wave === w ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-ink-700'}"><div class="text-sm font-medium">${w}</div><div class="mt-1 text-xs text-slate-500">${done}/${xs.length} moved</div>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800"><div class="h-full bg-violet-500" style="width:${done / xs.length * 100}%"></div></div></button>`; }).join('')}</div>
      </div>
      <div class="card mt-4 overflow-hidden"><div class="flex items-center justify-between p-5 pb-3"><div class="font-semibold text-slate-900 dark:text-white">${migFilter.wave === 'all' ? 'All pipelines' : migFilter.wave}</div>${migFilter.wave !== 'all' ? '<button data-wave="all" class="text-sm text-brand-700 hover:underline dark:text-brand-300">Show all</button>' : ''}</div>
        <div class="max-h-[520px] overflow-y-auto"><table class="w-full"><thead class="sticky top-0 bg-slate-50 dark:bg-ink-800"><tr><th class="th">Pipeline</th><th class="th">Wave</th><th class="th">Runs on</th><th class="th">Shadow parity</th><th class="th">Owner</th></tr></thead>
        <tbody class="divide-y divide-slate-100 dark:divide-ink-800">${rows.map((x) => `<tr><td class="td font-mono text-[13px]">${x.name}</td><td class="td text-slate-500">${x.wave}</td><td class="td">${engineChip(x.stage)}</td>
          <td class="td">${x.parity ? `<div class="flex items-center gap-2">${chip(x.parity)}<span class="text-xs text-slate-500">${x.parityRuns}/10 runs</span></div>` : '<span class="text-slate-400">–</span>'}</td><td class="td text-slate-500">${esc(x.owner)}</td></tr>`).join('')}</tbody></table></div></div>`;
  };

  // ---------- Router ----------
  function route() {
    const hash = location.hash.replace(/^#\/?/, '') || 'overview';
    const [pathPart, query] = hash.split('?');
    const [name, arg] = pathPart.split('/');
    const params = new URLSearchParams(query || '');
    const v = views[name] || views.overview;
    if (name === 'asset' && arg !== route.lastAsset) { assetTab = 'partitions'; partSel = null; route.lastAsset = arg; }
    $('#view').innerHTML = v(arg && decodeURIComponent(arg), params);
    renderNav(views[name] ? name : 'overview');
    if (name === 'assets') renderAssetRows();
    if (name === 'runs') renderRunRows();
    if (name === 'graph') drawGraph();
    if (name === 'backfills' && arg === 'new') bfPreview();
    closeSidebar(); closeDrawer();
    window.scrollTo(0, 0);
  }
  const rerender = () => { const y = window.scrollY; route(); window.scrollTo(0, y); };

  // ---------- Events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-run],[data-act],[data-tab],[data-part],[data-zoom],[data-pick],[data-sort],[data-rs],[data-wave],[data-close-drawer],[data-close-palette],#clearF');
    if (!t) return;
    if (t.matches('tr[data-run]')) { const [id, rid] = t.dataset.run.split('|'); openRun(id, rid); return; }
    if (t.hasAttribute('data-close-drawer')) return closeDrawer();
    if (t.hasAttribute('data-close-palette')) return closePalette();
    if (t.id === 'clearF') { Object.assign(assetFilter, { q: '', layer: 'all', status: 'all', engine: 'all' }); return rerender(); }
    if (t.dataset.tab) { assetTab = t.dataset.tab; const k = location.hash.split('/')[2]; $$('[data-tab]').forEach((b) => b.classList.toggle('active', b === t)); $('#tabBody').innerHTML = assetTabBody(D.byKey[decodeURIComponent(k)]); return; }
    if (t.dataset.part != null) {
      const i = +t.dataset.part;
      partSel = e.shiftKey && partSel ? [partSel[0], i] : [i, i];
      const k = decodeURIComponent(location.hash.split('/')[2]); $('#tabBody').innerHTML = assetTabBody(D.byKey[k]); return;
    }
    if (t.dataset.zoom) {
      const g = graphState;
      if (t.dataset.zoom === 'in') g.scale = Math.min(2.2, g.scale * 1.2);
      if (t.dataset.zoom === 'out') g.scale = Math.max(0.4, g.scale / 1.2);
      if (t.dataset.zoom === 'fit') Object.assign(g, { scale: 1, tx: 0, ty: 0 });
      return drawGraph();
    }
    if (t.dataset.pick != null) { graphState.sel = t.dataset.pick || null; return drawGraph(); }
    if (t.dataset.sort) { assetFilter.sort = t.dataset.sort; return renderAssetRows(); }
    if (t.dataset.rs) { runFilter.status = t.dataset.rs; return rerender(); }
    if (t.dataset.wave) { migFilter.wave = t.dataset.wave; return rerender(); }

    const act = t.dataset.act;
    if (act === 'materialize') { const k = t.dataset.asset; const today = D.NOW.toISOString().slice(0, 10); D.runs.unshift({ id: `asset/${k}/${today}`, runId: Math.random().toString(16).slice(2, 10), asset: k, partition: today, trigger: 'manual', status: 'running', startedAt: D.NOW, durationSec: null, queue: D.byKey[k].queue, attempts: 1, priority: 2 }); toast(`Started <span class="font-mono">asset/${esc(k)}/${today}</span> at priority 2.`); }
    if (act === 'ext') toast(`In the real app this opens ${esc(t.dataset.target)} at the matching page.`, 'info');
    if (act === 'copy') { navigator.clipboard?.writeText($('pre')?.textContent || ''); toast('Definition copied.'); }
    if (act === 'clearSel') { partSel = null; $('#tabBody').innerHTML = assetTabBody(D.byKey[t.closest('main') && decodeURIComponent(location.hash.split('/')[2])]); }
    if (act === 'selectGaps') { const ds = D.partitions[t.dataset.asset]; const idx = ds.map((d, i) => d.status !== 'materialized' ? i : -1).filter((i) => i >= 0); if (idx.length) { partSel = [Math.min(...idx), Math.max(...idx)]; $('#tabBody').innerHTML = assetTabBody(D.byKey[t.dataset.asset]); } }
    if (act === 'rerun') { toast(`Rerun started for <span class="font-mono">${esc(t.dataset.run)}</span>.`); closeDrawer(); }
    if (act === 'cancel') { const r = D.runs.find((x) => x.id === t.dataset.run && x.status === 'running'); if (r) { r.status = 'canceled'; r.durationSec = 61; } toast('Cancel request sent to Temporal.', 'warn'); closeDrawer(); rerender(); }
    if (act === 'rerunFailed') { const n = D.runs.filter((r) => r.status === 'failed').length; toast(`Rerunning ${n} failed workflows.`); }
    const bf = t.dataset.bf && D.backfills.find((b) => b.id === t.dataset.bf);
    if (act === 'pauseBf') { bf.status = 'paused'; toast(`Paused ${bf.id}. Running partitions finish first.`, 'warn'); rerender(); }
    if (act === 'resumeBf') { bf.status = 'running'; toast(`Resumed ${bf.id}.`); rerender(); }
    if (act === 'retryBf') { bf.failed = 0; bf.status = 'running'; toast(`Retrying failed partitions of ${bf.id}.`); rerender(); }
    if (act === 'cancelBf') { if (confirmInline(t)) { bf.status = 'canceled'; toast(`Canceled ${bf.id}.`, 'warn'); rerender(); } }
    if (act === 'toggleEager') { const on = t.getAttribute('aria-checked') === 'true'; t.setAttribute('aria-checked', String(!on)); t.firstElementChild.classList.toggle('translate-x-5', !on); toast(`Eager automation ${on ? 'paused' : 'resumed'} for <span class="font-mono">${esc(t.dataset.asset)}</span>.`, on ? 'warn' : 'ok'); }
  });
  // Two-step confirm without a browser dialog.
  function confirmInline(btn) {
    if (btn.dataset.armed) return true;
    btn.dataset.armed = '1'; const txt = btn.textContent; btn.textContent = 'Click again to cancel';
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = txt; } }, 3000);
    return false;
  }

  document.addEventListener('input', (e) => {
    if (e.target.id === 'aq') { assetFilter.q = e.target.value; renderAssetRows(); }
    if (e.target.id === 'rq') { runFilter.q = e.target.value; renderRunRows(); }
    if (e.target.closest('#bfForm')) bfPreview();
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'al') assetFilter.layer = e.target.value;
    if (id === 'as') assetFilter.status = e.target.value;
    if (id === 'ae') assetFilter.engine = e.target.value;
    if (['al', 'as', 'ae'].includes(id)) renderAssetRows();
    if (id === 'rt') { runFilter.trigger = e.target.value; renderRunRows(); }
    if (id === 'gg') { graphState.group = e.target.value; graphState.sel = null; drawGraph(); }
    if (id === 'envSel') toast(`Switched to ${esc(e.target.value)}. Sample data stays the same in the prototype.`, 'info');
    if (e.target.closest('#bfForm')) bfPreview();
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'bfForm') return;
    e.preventDefault();
    const p = bfPreview(); if (!p || !p.parts) { toast('Nothing to run for this selection.', 'warn'); return; }
    if (p.fd.get('dry')) { toast(`Dry run: ${p.parts} partition runs across ${p.keys.length} assets. Nothing was started.`, 'info'); return; }
    const id = `bf-${1043 + D.backfills.length - 3}`;
    D.backfills.unshift({ id, assets: p.keys, from: p.fd.get('from'), to: p.fd.get('to'), total: p.parts, done: 0, failed: 0, status: 'running', priority: +p.fd.get('priority'), parallel: +p.fd.get('parallel'), by: 'You', startedMins: 0 });
    toast(`Launched ${id}: ${p.parts} partition runs.`);
    location.hash = '#/backfills';
  });

  // Graph pan and zoom
  let drag = null;
  document.addEventListener('mousedown', (e) => {
    const svg = e.target.closest('#graph'); if (!svg) return;
    const node = e.target.closest('[data-node]');
    if (node) { graphState.sel = graphState.sel === node.dataset.node ? null : node.dataset.node; drawGraph(); return; }
    drag = { x: e.clientX, y: e.clientY, tx: graphState.tx, ty: graphState.ty }; svg.classList.add('cursor-grabbing');
  });
  document.addEventListener('mousemove', (e) => {
    if (!drag) return;
    graphState.tx = drag.tx + (e.clientX - drag.x); graphState.ty = drag.ty + (e.clientY - drag.y);
    const vp = $('#vp'); if (vp) vp.setAttribute('transform', `translate(${graphState.tx},${graphState.ty}) scale(${graphState.scale})`);
  });
  document.addEventListener('mouseup', () => { drag = null; $('#graph')?.classList.remove('cursor-grabbing'); });
  document.addEventListener('wheel', (e) => {
    if (!e.target.closest('#graph')) return;
    e.preventDefault();
    graphState.scale = Math.min(2.2, Math.max(0.4, graphState.scale * (e.deltaY < 0 ? 1.08 : 0.93)));
    const vp = $('#vp'); if (vp) vp.setAttribute('transform', `translate(${graphState.tx},${graphState.ty}) scale(${graphState.scale})`);
  }, { passive: false });

  // ---------- Command palette ----------
  let palItems = [], palIdx = 0;
  function paletteSource() {
    return [
      ...NAV.flatMap(([, items]) => items.map(([id, label]) => ({ label: `Go to ${label}`, hint: 'page', run: () => (location.hash = `#/${id}`) }))),
      { label: 'Start a new backfill', hint: 'action', run: () => (location.hash = '#/backfills/new') },
      { label: 'Toggle dark mode', hint: 'action', run: toggleTheme },
      ...D.assets.map((a) => ({ label: a.key, hint: `${a.layer} asset`, mono: true, run: () => (location.hash = `#/asset/${a.key}`) })),
      ...D.runs.slice(0, 20).map((r) => ({ label: r.id, hint: `run · ${r.status}`, mono: true, run: () => { location.hash = '#/runs'; setTimeout(() => openRun(r.id, r.runId), 0); } })),
    ];
  }
  function renderPalette() {
    const q = $('#paletteInput').value.toLowerCase().trim();
    palItems = paletteSource().filter((i) => !q || i.label.toLowerCase().includes(q)).slice(0, 12);
    palIdx = Math.min(palIdx, Math.max(0, palItems.length - 1));
    $('#paletteList').innerHTML = palItems.length ? palItems.map((it, i) => `<li data-pi="${i}" class="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm ${i === palIdx ? 'bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : 'text-slate-700 dark:text-slate-200'}"><span class="${it.mono ? 'font-mono text-[13px]' : ''}">${esc(it.label)}</span><span class="text-xs text-slate-400">${esc(it.hint)}</span></li>`).join('')
      : '<li class="px-3 py-6 text-center text-sm text-slate-500">No matches</li>';
  }
  function openPalette() { $('#palette').classList.remove('hidden'); $('#paletteInput').value = ''; palIdx = 0; renderPalette(); $('#paletteInput').focus(); }
  function closePalette() { $('#palette').classList.add('hidden'); }
  $('#paletteInput').addEventListener('input', () => { palIdx = 0; renderPalette(); });
  $('#paletteList').addEventListener('click', (e) => { const li = e.target.closest('[data-pi]'); if (li) { closePalette(); palItems[+li.dataset.pi].run(); } });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#palette').classList.contains('hidden') ? openPalette() : closePalette(); return; }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); return; }
    if (e.key === 'Escape') { closePalette(); closeDrawer(); return; }
    if (!$('#palette').classList.contains('hidden')) {
      if (e.key === 'ArrowDown') { e.preventDefault(); palIdx = (palIdx + 1) % palItems.length; renderPalette(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); palIdx = (palIdx - 1 + palItems.length) % palItems.length; renderPalette(); }
      if (e.key === 'Enter' && palItems[palIdx]) { e.preventDefault(); closePalette(); palItems[palIdx].run(); }
    }
  });

  // ---------- Shell ----------
  function toggleTheme() { const d = document.documentElement.classList.toggle('dark'); localStorage.setItem('tdf-theme', d ? 'dark' : 'light'); if (location.hash.startsWith('#/graph')) drawGraph(); }
  function closeSidebar() { $('#sidebar').classList.add('-translate-x-full'); $('#scrim').classList.add('hidden'); }
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#searchBtn').addEventListener('click', openPalette);
  $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.remove('-translate-x-full'); $('#scrim').classList.remove('hidden'); });
  $('#scrim').addEventListener('click', closeSidebar);
  $('#drawerScrim').addEventListener('click', closeDrawer);
  window.addEventListener('hashchange', route);

  // Expose for tests.
  window.TDF_APP = { route, views, openRun, bfPreview };
  route();
})();
