/* Shared interface pieces: theme, toast, dialogs, actions, global search, keyboard. Loaded after app.js. */
(() => {
  const BX = window.BX, { I, esc, S, D } = BX;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- theme ---------- */
  BX.theme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  BX.toggleTheme = () => {
    const n = BX.theme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = n;
    try { localStorage.setItem('tdf-theme', n); } catch (e) { /* private mode: keep for this visit only */ }
    BX.render();
  };

  /* ---------- dialog: confirm or small form, one component ---------- */
  // o: { title, body (html), items: [[name, note]], fields: [[key, label, type, value, options]], reason, danger, label }
  BX.dialog = (o) => new Promise((resolve) => {
    const prev = document.activeElement, el = document.createElement('div');
    el.className = 'modal-scrim';
    const items = (o.items || []).length ? `<ul>${o.items.map(([n, x]) => `<li><span>${esc(n)}</span><span>${esc(x || '')}</span></li>`).join('')}</ul>` : '';
    const field = ([k, l, t, v, opts]) => `<label class="field">${esc(l)}${t === 'select'
      ? `<select class="fsel" name="${k}">${opts.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`
      : `<input class="fsel" name="${k}" type="${t || 'text'}" value="${esc(v == null ? '' : v)}">`}</label>`;
    el.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><h3>${esc(o.title)}</h3>${o.body ? `<p>${o.body}</p>` : ''}${items}
      ${(o.fields || []).length ? `<div class="grid2" style="grid-template-columns:${o.fields.length > 3 ? '1fr 1fr' : '1fr'}">${o.fields.map(field).join('')}</div>` : ''}
      ${o.reason ? '<label class="reason">Reason, saved with the action in Temporal<input type="text" name="reason" placeholder="Optional" autocomplete="off"></label>' : ''}
      <div class="acts"><button type="button" class="btn" data-no>Cancel</button><button type="submit" class="btn ${o.danger ? 'danger' : 'pri'}">${esc(o.label || 'Confirm')}</button></div></form>`;
    document.body.appendChild(el);
    const form = el.querySelector('form');
    const close = (v) => { el.remove(); document.removeEventListener('keydown', key, true); if (prev && prev.focus && document.contains(prev)) prev.focus(); resolve(v); };
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); }
      if (e.key === 'Tab') { const f = $$('button, input, select', form).filter((x) => !x.disabled); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', key, true);
    el.addEventListener('mousedown', (e) => { if (e.target === el) close(null); });
    form.querySelector('[data-no]').onclick = () => close(null);
    form.onsubmit = (e) => { e.preventDefault(); close(Object.fromEntries(new FormData(form))); };
    (o.danger ? form.querySelector('[data-no]') : form.querySelector('input, select') || form.querySelector('[type=submit]')).focus();
  });

  /* ---------- actions ---------- */
  // Every button that changes something goes through BX.act. Dangerous or bulk actions ask first and show what they will touch.
  const O = (S.over = { jobs: {}, alerts: {}, att: new Set() });
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const RULES = [
    { re: /^Terminate/, danger: true, reason: true, title: (n) => `Terminate ${n}?`, body: 'Stops each run at once, without cleanup. Only finally hooks still run. This cannot be undone.', label: 'Terminate' },
    { re: /^Cancel/, danger: true, reason: true, title: (n) => `Cancel ${n}?`, body: 'Asks each one to stop at its next safe point. Work already finished is kept.', label: 'Cancel' },
    { re: /^Roll back/, danger: true, reason: true, title: () => 'Roll back to v42?', body: 'Sends all new runs back to v42. Runs in flight finish on v43.', label: 'Roll back' },
    { re: /^Turn off/, danger: true, title: (n) => `Turn off ${n}?`, body: 'Alerts that match this rule stop going out until it is turned on again.', label: 'Turn off' },
    { re: /^Approve and apply/, danger: true, reason: true, title: (n) => `Delete rows for ${n}?`, body: 'Deletes the rows the dry run listed. This cannot be undone.', label: 'Delete rows' },
    { re: /^Ramp to/, confirm: true, reason: true, title: () => 'Ramp v43 to 50%?', body: 'Half of new runs move to v43. Runs in flight stay on their version.', label: 'Ramp up' },
    { re: /^Re-run from failed step/, many: true, title: (n) => `Re-run ${n} from the failed step?`, body: 'Starts a new run that resumes at the failed step. Steps that finished are not repeated.', label: 'Re-run' },
    { re: /^Run now/, confirm: true, title: (n) => `Run ${n} now?`, body: 'Starts one run outside the schedule, on the current code version.', label: 'Run now' },
    { re: /^Materialize/, many: true, title: (n) => `Build ${n}?`, body: 'Starts one run per asset. Parents that are out of date are built first.', label: 'Build' },
    { re: /^Pause/, many: true, title: (n) => `Pause ${n}?`, body: 'Schedules stop. Runs in flight finish. Resume at any time.', label: 'Pause',
      run: (c) => { c.ids.forEach((id) => { O.jobs[id] = { k: 'idle', status: 'Paused', next: 'Paused' }; }); return 'Paused ' + c.what + '.'; } },
    { re: /^Resume/, run: (c) => { c.ids.forEach((id) => { delete O.jobs[id]; }); return 'Resumed ' + c.what + '.'; } },
    { re: /^Acknowledge/, run: (c) => { c.ids.forEach((id) => { O.alerts[id] = { k: 'warn', status: 'Acknowledged' }; }); return 'Acknowledged ' + c.what + '. Paging stops.'; } },
    { re: /^Approve$/, run: (c) => { c.ids.forEach((id) => O.att.add(String(id))); return 'Approved. The run continues.'; } },
    { re: /^Reject/, danger: true, reason: true, title: (n) => `Reject ${n}?`, body: 'The run stops and is marked failed. Nothing waiting on it continues.', label: 'Reject', run: (c) => { c.ids.forEach((id) => O.att.add(String(id))); return 'Rejected. The run was stopped.'; } },
    { re: /^Discard/, danger: true, reason: true, title: (n) => `Discard records of ${n}?`, body: 'Deletes the parked records for good. They cannot be replayed afterwards.', label: 'Discard' },
    { re: /^Replay/, confirm: true, reason: true, title: (n) => `Replay records of ${n}?`, body: 'Sends the parked records again in small batches. Records that fail again stay parked.', label: 'Replay' },
    { re: /^Snooze/, run: (c) => { c.ids.forEach((id) => O.att.add(String(id))); return 'Snoozed for 4 hours.'; } },
  ];
  const FORMS = {
    'New backfill': { title: 'New backfill', body: 'One run per partition. Finished partitions can be skipped.', label: 'Start backfill', reason: true, done: 'Backfill started.',
      fields: [['asset', 'Asset', 'select', 'SEMANTIC.CUSTOMER.CUSTOMER_360', ['SEMANTIC.CUSTOMER.CUSTOMER_360', 'SEMANTIC.REVENUE.ARR_DAILY', 'CLEAN.SALESFORCE.ACCOUNT', 'CLEAN.GAINSIGHT_PX.EVENTS']], ['par', 'Parallel runs', 'number', 4], ['from', 'From', 'date', '2026-09-18'], ['to', 'To', 'date', '2026-12-16']] },
    'Add source': { title: 'Add a source', body: 'Creates an ingestion job on the standard structure. Data lands in RAW exactly as loaded.', label: 'Create job', done: 'Job created.',
      fields: [['name', 'Source name', 'text', ''], ['kind', 'Loader', 'select', 'dlt', ['dlt', 'Custom on the base class']], ['when', 'Schedule', 'select', 'Hourly', ['Every 15 min', 'Hourly', 'Daily', 'On new files']], ['dbt', 'Run dbt after load', 'select', 'Yes', ['Yes', 'No']]] },
    'New retention policy': { title: 'New retention policy', body: 'The first run is always a dry run. Nothing is deleted until you approve it.', label: 'Create policy', done: 'Policy created. A dry run is queued.',
      fields: [['table', 'Table', 'text', 'RAW.'], ['keep', 'Keep for', 'select', '13 months', ['90 days', '13 months', '2 years', '7 years']], ['by', 'Measured by column', 'text', 'loaded_at']] },
  };
  FORMS['Run with config…'] = { title: 'Run with config', body: 'Starts one run now with the settings below. The job’s defaults are filled in.', label: 'Run now', reason: true, done: 'Run started.',
    fields: [['mode', 'Load mode', 'select', 'Incremental', ['Incremental', 'Full refresh']], ['tables', 'Tables', 'text', 'All tables'], ['from', 'Reload from', 'date', ''], ['limit', 'Row limit per table', 'number', ''], ['prio', 'Priority', 'select', 'Normal', ['Low', 'Normal', 'High']], ['code', 'Code version', 'select', 'v42 (current)', ['v42 (current)', 'v43 (ramping)']]] };
  FORMS['Edit limits…'] = { title: 'Runtime limits', body: 'Each limit becomes a Temporal timeout or a framework rule. New runs only.', label: 'Save', reason: true, done: 'Limits saved.',
    fields: [['start', 'Must start within', 'select', '10 minutes', ['5 minutes', '10 minutes', '30 minutes']], ['max', 'Maximum run time', 'select', '30 minutes', ['10 minutes', '30 minutes', '2 hours', '6 hours']], ['sla', 'Must finish by (UTC)', 'text', '06:00'], ['overlap', 'If still running', 'select', 'Skip the tick', ['Skip the tick', 'Queue one', 'Run in parallel', 'Cancel the old run']], ['pause', 'Pause after failed runs', 'number', 3], ['prio', 'Priority', 'select', 'Normal', ['Low', 'Normal', 'High']]] };
  FORMS['Reset watermark…'] = { title: 'Reset watermark', body: 'The next run reloads from the point you pick. Merge keys keep the reload free of duplicates.', label: 'Reset', reason: true, done: 'Watermark reset.',
    fields: [['tables', 'Tables', 'text', 'All tables'], ['to', 'Reload from', 'select', '1 day ago', ['1 day ago', '7 days ago', 'The beginning']]] };
  FORMS['New schedule'] = { title: 'New schedule', body: 'Starts one job on a repeating time, following a calendar.', label: 'Create schedule', done: 'Schedule created.',
    fields: [['job', 'Job', 'select', 'ingest_salesforce', D.jobs.slice(0, 12).map((j) => j.name)], ['cron', 'Cron', 'text', '0 * * * *'], ['cal', 'Calendar', 'select', '24x7', ['24x7', 'Business days', 'Month start', 'Month end']], ['overlap', 'If still running', 'select', 'Skip the tick', ['Skip the tick', 'Queue one', 'Run in parallel']]] };
  FORMS['Run job'] = { title: 'Run a job', body: 'Starts one run now, outside the schedule.', label: 'Run now', done: 'Run started.', fields: [['job', 'Job', 'select', 'ingest_salesforce', D.jobs.slice(0, 12).map((j) => j.name)], ['code', 'Code version', 'select', 'v42 (current)', ['v42 (current)', 'v43 (ramping)']]] };
  const parseFacts = (root) => $$('dl.kv', root).flatMap((d) => $$('dt', d).map((t) => [t.textContent, t.nextElementSibling ? t.nextElementSibling.textContent : '']));
  const SAMPLE = ' Sample data, nothing was sent.';

  BX.act = async (label, ctx = {}) => {
    const names = ctx.names || [], n = names.length;
    const what = n === 1 ? names[0] : n ? plural(n, ctx.noun || 'item') : (ctx.what || 'it');
    const c = { ...ctx, ids: ctx.ids || [], what };
    const form = FORMS[label];
    if (form) { const v = await BX.dialog(form); if (v) BX.toast(form.done + SAMPLE); return; }
    if (/^Edit\b|^Edit /.test(label) && ctx.drawer) {
      const facts = parseFacts(ctx.drawer).filter(([k]) => k.length);
      if (facts.length) { const v = await BX.dialog({ title: label + ': ' + what, body: 'Changes apply to new runs. Runs in flight are not touched.', label: 'Save', fields: facts.map(([k, val], i) => ['f' + i, k, 'text', val]), reason: true }); if (v) BX.toast('Saved ' + what + '.' + SAMPLE); return; }
    }
    const rule = RULES.find((r) => r.re.test(label));
    if (rule && (rule.danger || rule.confirm || (rule.many && n > 1))) {
      const v = await BX.dialog({ title: rule.title(n > 1 ? plural(n, ctx.noun || 'item') : what), body: rule.body + (n > 1 ? ' This is a Temporal batch operation: you see the list before anything changes.' : ''), items: names.slice(0, 200).map((x) => [x]), danger: rule.danger, reason: rule.reason, label: rule.label });
      if (!v) return;
    }
    if (rule && rule.run) { BX.toast(rule.run(c)); BX.render(); return; }
    BX.toast(label.replace(/…$/, '') + (n ? ': ' + what : '') + '.' + SAMPLE);
  };

  document.addEventListener('click', (e) => {
    const x = e.target.closest('a.ext');
    if (x && x.getAttribute('href') === '#') { e.preventDefault(); BX.toast('Temporal UI opens from the address set in Settings, Connections.'); return; }
    const b = e.target.closest('button.btn');
    if (!b || b.disabled || b.hasAttribute('data-keep') || b.closest('.modal')) return;
    const label = b.textContent.replace(/\s+/g, ' ').trim();
    const bulk = b.closest('.bulk'), dr = b.closest('.drawer'), row = b.closest('[data-i]');
    let ctx = { route: S.route };
    if (bulk) ctx = { ...ctx, ids: JSON.parse(bulk.dataset.ids), names: JSON.parse(bulk.dataset.names), noun: bulk.dataset.noun };
    else if (dr) ctx = { ...ctx, ids: [dr.dataset.id], names: [dr.querySelector('h3').textContent], drawer: dr };
    else if (row) ctx = { ...ctx, ids: [row.dataset.i], names: [row.querySelector('.nm').textContent] };
    BX.act(label, ctx);
  });

  /* ---------- global search ---------- */
  let idx = null;
  const index = () => {
    if (idx) return idx;
    const out = [];
    BX.NAV.forEach(([, items]) => items.forEach(([r, l]) => out.push({ page: true, route: r, t: l, s: 'Page', q: l.toLowerCase() })));
    Object.entries(BX.lists).forEach(([route, cfg]) => Object.entries(cfg.views).forEach(([tab, view]) => {
      (typeof view.rows === 'function' ? view.rows() : view.rows).forEach((r) => { if (r.d && r.d.title) out.push({ route, tab, id: r.id, t: r.d.title, s: cfg.title + (view.title && view.title !== cfg.title ? ' · ' + view.title : ''), q: (r.d.title + ' ' + (r.q || '')).toLowerCase() }); });
    }));
    const seen = new Set();
    return (idx = out.filter((e) => { const k = e.route + '|' + e.t; if (seen.has(k)) return false; seen.add(k); return true; }));
  };
  const find = (q) => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return index().filter((e) => w.every((x) => e.q.includes(x))).sort((a, b) => (b.t.toLowerCase().startsWith(w[0]) - a.t.toLowerCase().startsWith(w[0])) || (b.page - a.page)).slice(0, 30);
  };
  BX.searchHtml = () => `<label class="find" id="gfind">${I('search', 14)}<input id="gq" placeholder="Search assets, jobs, runs" aria-label="Search everything" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="gres"><kbd>⌘K</kbd><div class="results" id="gres" role="listbox" hidden></div></label>`;
  BX.goTo = (e) => {
    if (!e.page) BX.listSelect(e.route, e.tab, e.id);
    const same = location.hash.replace(/\?.*/, '') === '#' + e.route;
    location.hash = e.route;
    if (same) BX.render();
  };
  BX.bindSearch = () => {
    const q = document.getElementById('gq'), box = document.getElementById('gres');
    if (!q) return;
    let hits = [], on = 0;
    const paint = () => {
      if (!q.value.trim()) { box.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
      hits = find(q.value); on = Math.min(on, Math.max(hits.length - 1, 0));
      let last = '', h = '';
      hits.forEach((e, i) => { const g = e.page ? 'Pages' : e.s.split(' · ')[0]; if (g !== last) { h += `<h6>${esc(g)}</h6>`; last = g; } h += `<div class="res ${i === on ? 'on' : ''}" role="option" data-h="${i}"><span class="nm">${esc(e.t)}</span><span class="pn">${esc(e.page ? 'Open' : e.s.split(' · ')[1] || '')}</span></div>`; });
      box.innerHTML = (h || '<div class="none">Nothing found. Try a job name, an asset or a run ID.</div>') + (hits.length ? '<div class="hint">↑ ↓ to move, Enter to open, Esc to close</div>' : '');
      box.hidden = false; q.setAttribute('aria-expanded', 'true');
      const cur = box.querySelector('.res.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
    };
    const open = (i) => { if (!hits[i]) return; box.hidden = true; q.value = ''; q.blur(); S.searching = false; BX.goTo(hits[i]); };
    q.oninput = () => { on = 0; paint(); };
    q.onfocus = paint;
    q.onkeydown = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); on = Math.min(on + 1, hits.length - 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); on = Math.max(on - 1, 0); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); open(on); }
      else if (e.key === 'Escape') { e.stopPropagation(); q.value = ''; box.hidden = true; q.blur(); document.querySelector('.shell').classList.remove('searching'); S.searching = false; }
    };
    box.onmousedown = (e) => { const r = e.target.closest('[data-h]'); if (r) { e.preventDefault(); open(+r.dataset.h); } };
    q.onblur = () => setTimeout(() => { if (document.activeElement !== q) { box.hidden = true; if (S.searching && !q.value) { S.searching = false; const sh = document.querySelector('.shell'); if (sh) sh.classList.remove('searching'); } } }, 120);
  };
  BX.focusSearch = () => {
    const sh = document.querySelector('.shell'); if (!sh) return;
    if (matchMedia('(max-width: 900px)').matches) { S.searching = true; sh.classList.add('searching'); }
    const q = document.getElementById('gq'); if (q) { q.focus(); q.select(); }
  };

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); BX.focusSearch(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); BX.focusSearch(); }
    else if (e.key === 'Escape' && !document.querySelector('.modal-scrim')) {
      const c = document.querySelector('[data-close]'); if (c && !typing) c.click();
      if (S.navOpen) { S.navOpen = false; BX.render(); }
    }
  });
})();
