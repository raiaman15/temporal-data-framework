/* Generic ledger screen: header, tabs, filters, search, bulk bar, rows, pager, docked drawer, and the empty, loading and error states.
   Every list screen (Jobs, Runs, Alerts, Assets, Quality, Governance, Workers, Utilities, Activity, Settings) is a config for this.
   view.rows is an array, or a function returning one (so rows can change when you act on them). */
(() => {
  const { I, esc, lamp, shell, drawer, kv, colour, S, BIND, render, head } = window.BX;
  const L = {}; // per-screen state
  const SIZES = [10, 25, 50];
  const runin = (parts) => `<p class="runin">${parts.map((p) => `<span>${p}</span>`).join('')}</p>`;
  const st = (n, cfg) => (L[n] = L[n] || { tab: cfg.tabs ? cfg.tabs[0][0] : 'main', f: {}, q: '', sel: null, chk: new Set(), page: 0, size: 10 });
  const rowsOf = (view) => (typeof view.rows === 'function' ? view.rows() : view.rows);
  const match = (r, s) => Object.entries(s.f).every(([k, v]) => !v || v === 'All' || r.f[k] === v) && (!s.q || (r.q || '').toLowerCase().includes(s.q.toLowerCase()));
  const nameOf = (r) => (r.d && r.d.title) || r.id;
  const reset = (s) => { s.page = 0; };

  function build(name, cfg) {
    window.BX.lists[name] = cfg;
    window.BX.V[name] = () => {
      const s = st(name, cfg), view = cfg.views[s.tab], all = S.state === 'empty' ? [] : rowsOf(view);
      const rows = all.filter((r) => match(r, s));
      const pages = Math.max(1, Math.ceil(rows.length / s.size)); s.page = Math.min(s.page, pages - 1);
      const from = s.page * s.size, shown = rows.slice(from, from + s.size);
      const sel = all.find((r) => r.id === s.sel);
      const filtering = rows.length !== all.length || Object.values(s.f).some((v) => v && v !== 'All');
      // Column flag in the 5th place: 'd' = leave out while a drawer is open, 'p' = leave out on phones.
      const keep = view.cols.map((c) => !(sel && sel.d && (c[4] || '').includes('d'))), cols = view.cols.filter((c, i) => keep[i]);
      const grid = 'grid-template-columns:' + (view.select ? '24px ' : '') + cols.map((c) => c[1]).join(' ');
      const cell = (c, col) => `<span class="${col[2] === 'r' ? 'r' : ''} ${col[3] || ''} ${(col[4] || '').includes('p') ? 'hp' : ''}">${c}</span>`;
      const tabs = cfg.tabs ? `<div class="seg tabsrow" role="tablist">${cfg.tabs.map(([k, l, n]) => { const c = typeof n === 'function' ? n() : n; return `<button role="tab" aria-selected="${s.tab === k}" data-tab="${k}" class="${s.tab === k ? 'on' : ''}">${l}${c ? `<span class="n">${c}</span>` : ''}</button>`; }).join('')}</div>` : '';
      const tools = all.length ? `<div class="tools">${(view.filters || []).map((f) => `<label class="flt">${f.l}<select data-flt="${f.k}">${f.o.map((o) => `<option ${s.f[f.k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}
        ${view.search ? `<label class="find">${I('search', 14)}<input id="lq" placeholder="${esc(view.search)}" aria-label="${esc(view.search)}" value="${esc(s.q)}"></label>` : ''}<span style="margin-left:auto;color:var(--pencil)">${filtering ? `${rows.length} of ${all.length}` : all.length} ${filtering ? 'shown' : 'in total'}${filtering ? ' · <button class="clear" data-clearf>Clear filters</button>' : ''}</span></div>` : '';
      const chosen = view.select ? all.filter((r) => s.chk.has(r.id)) : [];
      const bulk = view.select && chosen.length ? `<div class="bulk" data-ids="${esc(JSON.stringify(chosen.map((r) => r.id)))}" data-names="${esc(JSON.stringify(chosen.map(nameOf)))}" data-noun="${esc(cfg.noun || 'item')}"><b>${chosen.length} selected</b>${view.bulk.map((b) => `<button class="btn sm">${b}</button>`).join('')}<button class="btn sm" data-clear data-keep>Clear</button><span class="pn">Temporal batch operation. You see the list before anything changes.</span></div>` : '';
      const onPage = shown.length && shown.every((r) => s.chk.has(r.id));
      const header = all.length ? `<div class="row hd" style="${grid}">${view.select ? `<span><input type="checkbox" class="chk" data-all ${onPage ? 'checked' : ''} aria-label="Select all on this page"></span>` : ''}${cols.map((c) => cell(c[0], c)).join('')}</div>` : '';
      const body = shown.map((r) => `<div class="row ${sel && sel.id === r.id ? 'sel' : ''} ${r.cls || ''}" data-id="${esc(r.id)}" ${r.d ? 'tabindex="0"' : ''} style="${grid}">${view.select ? `<span><input type="checkbox" class="chk" data-chk="${esc(r.id)}" ${s.chk.has(r.id) ? 'checked' : ''} aria-label="Select ${esc(nameOf(r))}"></span>` : ''}${r.c.filter((x, i) => keep[i]).map((c, i) => cell(c, cols[i])).join('')}</div>`).join('');
      const empty = !all.length
        ? `<div class="state"><h3>${esc(view.emptyTitle || 'Nothing here yet')}</h3><p>${esc(view.empty || 'New items show up here as soon as they exist.')}</p>${cfg.acts ? `<div class="acts">${cfg.acts}</div>` : ''}</div>`
        : !rows.length ? `<div class="state"><h3>Nothing matches</h3><p>No ${esc((view.title || cfg.title).toLowerCase())} fit ${s.q ? `“${esc(s.q)}”` : 'these filters'}. Try fewer words or clear the filters.</p><div class="acts"><button class="btn" data-keep data-clearf>Clear filters</button></div></div>` : '';
      const total = rows.length, a = total ? from + 1 : 0, z = Math.min(from + s.size, total);
      const pager = total > SIZES[0] ? `<div class="pager"><span class="size">Rows<select data-size aria-label="Rows per page">${SIZES.map((n) => `<option ${n === s.size ? 'selected' : ''}>${n}</option>`).join('')}</select></span><span>${a} to ${z} of ${total}</span>
        <span class="pg"><button class="btn sm" data-keep data-pg="-1" ${s.page === 0 ? 'disabled' : ''} aria-label="Previous page">‹</button><span>${s.page + 1} / ${pages}</span><button class="btn sm" data-keep data-pg="1" ${s.page >= pages - 1 ? 'disabled' : ''} aria-label="Next page">›</button></span></div>` : '';
      const inner = head(cfg.title, cfg.lede, cfg.acts || '', cfg.runin ? runin(cfg.runin) : '') + tabs +
        `<section class="blk"${tabs ? ' style="margin-top:-8px"' : ''}>${view.title ? `<h2>${view.title}${view.note ? ` <small>${view.note}</small>` : ''}</h2>` : ''}${tools}${bulk}${header}${body}${empty}${pager}</section>`;
      let dr = '';
      if (sel && sel.d) {
        const d = sel.d;
        const b = (d.say ? `<p class="say" style="--c:var(--${colour[d.k] || 'faint'})">${esc(d.say)}</p>` : '') + (d.facts ? kv(d.facts) : '') +
          (d.code ? `<div><div class="lab">${esc(d.codeLabel || 'Detail')}</div><pre class="code">${esc(d.code)}</pre></div>` : '') +
          (d.items ? `<div><div class="lab">${esc(d.itemsTitle || '')}</div>${d.items.map(([t, k, x]) => `<div class="item">${lamp(k, '', true)}<span>${esc(t)}</span><span class="pn">${esc(x || '')}</span></div>`).join('')}</div>` : '') + (d.html || '');
        dr = drawer(d.title, d.sub || '', d.k || 'idle', d.status || '', b, d.acts || '', sel.id);
      }
      return shell(cfg.title, inner, dr);
    };
    BIND[name] = ($) => {
      const s = st(name, cfg), view = cfg.views[s.tab];
      const refocus = (id) => { const n = document.getElementById(id); if (n) n.focus(); };
      $('[data-tab]').forEach((b) => b.onclick = () => { s.tab = b.dataset.tab; s.f = {}; s.q = ''; s.sel = null; s.chk = new Set(); reset(s); render(); });
      $('[data-flt]').forEach((x) => x.onchange = () => { s.f[x.dataset.flt] = x.value; reset(s); render(); });
      $('.row[data-id]').forEach((r) => { r.onclick = (e) => { if (e.target.closest('a,button,input,select')) return; s.sel = r.dataset.id; render(); };
        r.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === r) { e.preventDefault(); s.sel = r.dataset.id; render(); const n = document.querySelector('.drawer h3'); if (n) { n.tabIndex = -1; n.focus(); } } }; });
      $('[data-chk]').forEach((c) => c.onchange = () => { c.checked ? s.chk.add(c.dataset.chk) : s.chk.delete(c.dataset.chk); render(); });
      $('[data-all]').forEach((c) => c.onchange = () => { const rs = rowsOf(view).filter((r) => match(r, s)).slice(s.page * s.size, s.page * s.size + s.size); rs.forEach((r) => (c.checked ? s.chk.add(r.id) : s.chk.delete(r.id))); render(); });
      $('[data-clear]').forEach((b) => b.onclick = () => { s.chk = new Set(); render(); });
      $('[data-clearf]').forEach((b) => { b.onclick = () => { s.f = {}; s.q = ''; reset(s); render(); }; });
      $('[data-pg]').forEach((b) => b.onclick = () => { s.page += +b.dataset.pg; render(); window.scrollTo(0, 0); });
      $('[data-size]').forEach((x) => x.onchange = () => { s.size = +x.value; reset(s); render(); });
      const q = $('#lq')[0]; if (q) q.oninput = () => { s.q = q.value; reset(s); const p = q.selectionStart; render(); const n = $('#lq')[0]; n.focus(); n.setSelectionRange(p, p); };
    };
  }
  /* Used by the top search: jump to a tab and open a row with its drawer. */
  window.BX.listSelect = (name, tab, id) => {
    const cfg = window.BX.lists[name], s = st(name, cfg);
    s.tab = tab; s.f = {}; s.q = ''; s.sel = id; s.chk = new Set();
    const i = rowsOf(cfg.views[tab]).findIndex((r) => r.id === id); s.page = i < 0 ? 0 : Math.floor(i / s.size);
  };
  window.BX.listClose = (name) => { if (L[name]) L[name].sel = null; };
  window.BX.list = build; window.BX.runin = runin; window.BX.listState = L;
})();
