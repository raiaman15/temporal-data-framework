/* Generic ledger screen: header, optional tabs, filters, search, bulk bar, rows, pager, docked drawer.
   Every list screen in Design B (Runs, Alerts, Assets, Quality, Governance, Workers, Utilities, Activity, Settings) is a config for this. */
(() => {
  const { I, esc, lamp, shell, drawer, kv, colour, S, V, BIND, render, head } = window.BX;
  const L = {}; // per-screen state
  const runin = (parts) => `<p class="runin">${parts.map((p) => `<span>${p}</span>`).join('')}</p>`;
  const st = (n, cfg) => (L[n] = L[n] || { tab: cfg.tabs ? cfg.tabs[0][0] : 'main', f: {}, q: '', sel: null, chk: new Set() });

  function build(name, cfg) {
    window.BX.V[name] = () => {
      const s = st(name, cfg), view = cfg.views[s.tab];
      const rows = view.rows.filter((r) => Object.entries(s.f).every(([k, v]) => !v || v === 'All' || r.f[k] === v) && (!s.q || (r.q || '').toLowerCase().includes(s.q.toLowerCase())));
      const sel = view.rows.find((r) => r.id === s.sel);
      const grid = 'grid-template-columns:' + (view.select ? '24px ' : '') + view.cols.map((c) => c[1]).join(' ');
      const cell = (c, i) => `<span class="${view.cols[i][2] === 'r' ? 'r' : ''} ${view.cols[i][3] || ''}">${c}</span>`;
      const tabs = cfg.tabs ? `<div class="seg tabsrow">${cfg.tabs.map(([k, l, n]) => `<button data-tab="${k}" class="${s.tab === k ? 'on' : ''}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>` : '';
      const tools = `<div class="tools">${(view.filters || []).map((f) => `<label class="flt">${f.l}<select data-flt="${f.k}">${f.o.map((o) => `<option ${s.f[f.k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}
        ${view.search ? `<label class="find">${I('search', 14)}<input id="lq" placeholder="${esc(view.search)}" value="${esc(s.q)}"></label>` : ''}<span style="margin-left:auto;color:var(--pencil)">${rows.length} shown</span></div>`;
      const bulk = view.select && s.chk.size ? `<div class="bulk"><b>${s.chk.size} selected</b>${view.bulk.map((b) => `<button class="btn sm">${b}</button>`).join('')}<button class="btn sm" data-clear data-keep>Clear</button><span class="pn">Temporal batch operation. You see the list before anything changes.</span></div>` : '';
      const header = `<div class="row hd" style="${grid}">${view.select ? '<span></span>' : ''}${view.cols.map((c, i) => cell(c[0], i)).join('')}</div>`;
      const body = rows.map((r) => `<div class="row ${sel && sel.id === r.id ? 'sel' : ''} ${r.cls || ''}" data-id="${r.id}" style="${grid}">${view.select ? `<span><input type="checkbox" class="chk" data-chk="${r.id}" ${s.chk.has(r.id) ? 'checked' : ''} aria-label="Select"></span>` : ''}${r.c.map(cell).join('')}</div>`).join('') || '<div class="row" style="cursor:default;color:var(--pencil)">Nothing matches.</div>';
      const pager = view.pager ? `<div class="pager"><span>${view.pager}</span><span class="pg"><button class="btn sm" disabled>‹</button><button class="btn sm" disabled>›</button></span></div>` : '';
      const inner = head(cfg.title, cfg.lede, cfg.acts || '', cfg.runin ? runin(cfg.runin) : '') + tabs +
        `<section class="blk"${tabs ? ' style="margin-top:-8px"' : ''}>${view.title ? `<h2>${view.title}${view.note ? ` <small>${view.note}</small>` : ''}</h2>` : ''}${tools}${bulk}${header}${body}${pager}</section>`;
      let dr = '';
      if (sel && sel.d) {
        const d = sel.d;
        const b = (d.say ? `<p class="say" style="--c:var(--${colour[d.k] || 'faint'})">${esc(d.say)}</p>` : '') + (d.facts ? kv(d.facts) : '') +
          (d.code ? `<div><div class="lab">${esc(d.codeLabel || 'Detail')}</div><pre class="code">${esc(d.code)}</pre></div>` : '') +
          (d.items ? `<div><div class="lab">${esc(d.itemsTitle || '')}</div>${d.items.map(([t, k, x]) => `<div class="item">${lamp(k, '', true)}<span>${esc(t)}</span><span class="pn">${esc(x || '')}</span></div>`).join('')}</div>` : '') + (d.html || '');
        dr = drawer(d.title, d.sub || '', d.k || 'idle', d.status || '', b, d.acts || '');
      }
      return shell(cfg.title, inner, dr);
    };
    BIND[name] = ($) => {
      const s = st(name, cfg), view = cfg.views[s.tab];
      $('[data-tab]').forEach((b) => b.onclick = () => { s.tab = b.dataset.tab; s.f = {}; s.q = ''; s.sel = null; s.chk = new Set(); render(); });
      $('[data-flt]').forEach((x) => x.onchange = () => { s.f[x.dataset.flt] = x.value; render(); });
      $('.row[data-id]').forEach((r) => r.onclick = (e) => { if (e.target.closest('a,button,input,select')) return; s.sel = r.dataset.id; render(); });
      $('[data-chk]').forEach((c) => c.onchange = () => { c.checked ? s.chk.add(c.dataset.chk) : s.chk.delete(c.dataset.chk); render(); });
      $('[data-clear]').forEach((b) => b.onclick = () => { s.chk = new Set(); render(); });
      $('[data-close]').forEach((b) => b.onclick = () => { s.sel = null; render(); });
      const q = $('#lq')[0]; if (q) q.oninput = () => { s.q = q.value; const p = q.selectionStart; render(); const n = $('#lq')[0]; n.focus(); n.setSelectionRange(p, p); };
    };
  }
  window.BX.list = build; window.BX.runin = runin; window.BX.listState = L;
})();
