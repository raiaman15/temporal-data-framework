class RunDetail extends Base {
  init() {
    return { tab: 'steps', sel: 2, act: 'rerun', bs: '5000' };
  }
  data() {
    return { title: 'Run 7c41e09a', tiles: [], card: { kind: 'rows', rows: [] } };
  }
  runVals() {
    const L = { mode: this.props.layout === 'mobile' ? 'is-m' : this.props.layout === 'desktop' ? 'is-d' : '' };
    const nl = {};
    for (const f of ["Main", "Runs", "RunDetail", "Alerts", "Jobs", "Assets", "AssetDetail", "Checks", "Governance", "Workers", "Utilities", "CredentialRotation", "Activity", "Settings"]) nl[f] = this.href(f);
    const no = this.state.navOpen;
    const nav = { open: no, exp: no ? 'true' : 'false', show: () => this.setState({ navOpen: true }), hide: () => this.setState({ navOpen: false }) };
    const mono = "'JetBrains Mono', ui-monospace, monospace";
    const ERR = 'ActivityError: copy_into_snowflake failed (attempt 2 of 5)\n'
      + '  cause: ApplicationError: OperationalError 000630, retryable\n'
      + '  last heartbeat 11:13:58  rows_loaded=0 status=QUEUED warehouse=LOAD_S\n\n'
      + 'Traceback (most recent call last):\n'
      + '  File "tdf/assets/ingest.py", line 212, in copy_into_snowflake\n'
      + '    cur.execute(copy_sql, timeout=240)\n'
      + '  File "snowflake/connector/cursor.py", line 1083, in execute\n'
      + '    raise OperationalError(msg)\n'
      + 'snowflake.connector.errors.OperationalError: 000630 (57014): Statement reached its\n'
      + '  statement or warehouse timeout of 240 second(s) and was canceled.';
    // Steps: [name, type, k, status, started, duration, tries, detail]
    const STEPS = [
      ['fetch_since_cursor', 'Activity', 'ok', 'Done', '11:02:00', '1m 10s', '1', { sub: 'Activity · task queue ingest-api', facts: [['Result', '4,212 conversations'], ['Cursor', '2026-12-16T05:30Z'], ['Worker', 'ingest-api-7f9c']] }],
      ['write_raw_to_s3', 'Fan-out', 'ok', 'Done', '11:03:10', '2m 30s', '1', { sub: 'Fan-out over 3 files, 2 at a time', facts: [['Items', '3 of 3 done, 0 failed'], ['Failures allowed', '0%'], ['Output', 's3://raw/intercom/7c41e09a/'], ['Size', '38 MB, Parquet']] }],
      ['copy_into_snowflake', 'Activity', 'run', 'Retrying', '11:05:41', '23m 11s', '3 of 5', { sub: 'Activity · retries with backoff 30 s to 5 min', note: 'Tries 1 and 2 hit the Snowflake statement timeout. Try 3 is running.',
        facts: [['Last heartbeat', '11:28:52 · 2.1M of 4.2M rows'], ['Timeout per try', '4 minutes'], ['Warehouse', 'LOAD_M (from try 3)'], ['Worker', 'ingest-api-7f9c']], code: ERR, codeLabel: 'Last error' }],
      ['merge_into_raw', 'Activity', 'idle', 'Waiting', '', '', '', { sub: 'Activity · MERGE on conversation_id', facts: [['Starts after', 'copy_into_snowflake'], ['Writes', 'RAW.INTERCOM.CONVERSATIONS']] }],
      ['emit_lineage', 'Activity', 'idle', 'Waiting', '', '', '', { sub: 'Activity · OpenLineage', facts: [['Sends', 'COMPLETE or FAIL event to OpenMetadata']] }],
      ['on_success: run_dbt', 'Hook', 'idle', 'If succeeds', '', '', '', { sub: 'Exit hook', facts: [['Starts', 'dbt build CLEAN.INTERCOM'], ['Set by', 'Auto dbt on the job']] }],
      ['on_failure: alert', 'Hook', 'idle', 'If fails', '', '', '', { sub: 'Exit hook', facts: [['Sends', 'Slack #data-alerts'], ['Set by', 'Job alert switches']] }],
      ['finally: release_slot', 'Hook', 'idle', 'Always', '', '', '', { sub: 'Exit hook', facts: [['Frees', '1 slot in pool snowflake-load'], ['Also runs on', 'Cancel']] }],
    ];
    // Events: [time, what, detail, k, status, panel]
    const EV = [
      ['Live', 'copy_into_snowflake running', 'Try 3 of 5 · heartbeat 11:28:52', 'run', 'Pending', { sub: 'Pending activity, read live from Temporal', note: 'Last failure: Snowflake statement timeout (try 2).',
        facts: [['Scheduled', '11:05:41 · event 17'], ['Last started', '11:15:11'], ['Progress', '2.1M of 4.2M rows']], code: ERR, codeLabel: 'Last failure' }],
      ['11:21:30', 'Update set_batch_size', 'aman · 5,000 to 2,000 rows', 'ok', 'Accepted', { sub: 'Events 18 to 19 · WorkflowExecutionUpdateAccepted', facts: [['Sent by', 'aman'], ['Reason', 'Warehouse busy'], ['Result', 'batch_size = 2000']] }],
      ['11:05:41', 'copy_into_snowflake scheduled', 'Event 17 · up to 5 tries', 'idle', 'Scheduled', { sub: 'ActivityTaskScheduled', facts: [['Task queue', 'ingest-api'], ['Start to close', '4 minutes'], ['Heartbeat timeout', '60 seconds']],
        code: '{\n  "files": "s3://raw/intercom/7c41e09a/",\n  "table": "RAW.INTERCOM.CONVERSATIONS",\n  "batch_size": 5000\n}', codeLabel: 'Input' }],
      ['11:05:40', 'write_raw_to_s3 completed', 'Events 8 to 16 · 3 child items', 'ok', 'Completed', { sub: 'ActivityTaskCompleted', facts: [['Took', '2m 30s'], ['Size', '38 MB']] }],
      ['11:03:10', 'fetch_since_cursor completed', 'Events 5 to 7', 'ok', 'Completed', { sub: 'ActivityTaskCompleted', facts: [['Took', '1m 10s'], ['Rows', '4,212']] }],
      ['11:02:00', 'Run started', 'Events 1 to 4 · schedule ingest_intercom-hourly', 'ok', 'Started', { sub: 'WorkflowExecutionStarted', facts: [['Started by', 'Schedule ingest_intercom-hourly'], ['Code', 'v42 (pinned)'], ['Run timeout', '2 hours']],
        code: '{\n  "job": "ingest_intercom",\n  "mode": "incremental",\n  "tables": ["CONVERSATIONS", "CONTACTS"]\n}', codeLabel: 'Input' }],
    ];
    // Signals, queries, updates defined by the job
    const HS = [
      ['set_batch_size', 'Update', 'Rows per COPY batch', { sub: 'Update · the run validates and answers', segs: [{ legend: 'Rows per batch', key: 'bs', opts: [['2000', '2,000'], ['5000', '5,000'], ['20000', '20,000']] }], act: 'Send update' }],
      ['progress', 'Query', 'Read live progress', { sub: 'Query · read only', facts: [['Fetched', '4,212'], ['Written to S3', '3 files'], ['Loaded', '2.1M of 4.2M rows'], ['Cursor', '2026-12-16T05:30Z']], act: 'Run query' }],
      ['skip_to_next_window', 'Signal', 'Finish after this step', { sub: 'Signal · saves the cursor, nothing is lost', act: 'Send signal' }],
    ];
    const tab = this.state.tab, sel = this.state.sel;
    const pickRow = (i) => () => this.setState({ sel: i, copied: false, modal: false });
    const rowStyle = (i) => ({ on: sel === i ? 'true' : 'false', bg: sel === i ? '#F1F5FE' : '#FFFFFF', bl: sel === i ? 'var(--color-primary, #1F63E8)' : 'transparent' });
    const cell = (t, o) => Object.assign({ t, al: 'left', ff: 'inherit', c: 'var(--ink-900, #071224)', fw: 400, dot: false, dc: '' }, o || {});
    const stCell = (k, t) => { const s = this.st(k); return cell(t, { dot: true, dc: s.td, c: s.tc, fw: 500 }); };
    let list, D;
    if (tab === 'steps') {
      list = { cols: 'minmax(0, 1.6fr) 80px 110px 80px 70px 60px', heads: [['Step'], ['Type'], ['Status'], ['Started'], ['Duration', 'right'], ['Tries', 'right']].map(([t, al]) => ({ t, al: al || 'left' })),
        rows: STEPS.map((s, i) => ({ ...rowStyle(i), pick: pickRow(i), cells: [cell(s[0], { ff: mono, fw: 500 }), cell(s[1], { c: 'var(--neutral-600, #51607B)' }), stCell(s[2], s[3]), cell(s[4] || '—', { ff: mono }), cell(s[5] || '—', { al: 'right', ff: mono }), cell(s[6] || '—', { al: 'right', ff: mono })] })) };
      const s = STEPS[Math.min(sel, STEPS.length - 1)]; D = { title: s[0], k: s[2], status: s[3], ...s[7] };
    } else if (tab === 'events') {
      list = { cols: '72px minmax(0, 1.2fr) minmax(0, 1fr) 100px', heads: [['Time'], ['Event'], ['Detail'], ['Status']].map(([t]) => ({ t, al: 'left' })),
        rows: EV.map((e, i) => ({ ...rowStyle(i), pick: pickRow(i), cells: [cell(e[0], { ff: mono, c: e[0] === 'Live' ? '#1450C9' : 'var(--neutral-600, #51607B)', fw: e[0] === 'Live' ? 600 : 400 }), cell(e[1], { fw: 500 }), cell(e[2], { c: 'var(--neutral-600, #51607B)' }), stCell(e[3], e[4])] })) };
      const e = EV[Math.min(sel, EV.length - 1)]; D = { title: e[1], k: e[3], status: e[4], ...e[5] };
    } else {
      list = { cols: 'minmax(0, 1fr) 80px minmax(0, 1.2fr)', heads: [['Name'], ['Kind'], ['What it does']].map(([t]) => ({ t, al: 'left' })),
        rows: HS.map((h, i) => ({ ...rowStyle(i), pick: pickRow(i), cells: [cell(h[0], { ff: mono, fw: 500 }), cell(h[1], { c: 'var(--neutral-600, #51607B)' }), cell(h[2], { c: 'var(--neutral-600, #51607B)' })] })) };
      const h = HS[Math.min(sel, HS.length - 1)]; D = { title: h[0], k: 'idle', status: h[1], ...h[3] };
    }
    const copied = this.state.copied;
    const code = D.code || '';
    const lines = code.split('\n');
    const isErr = /error|failure/i.test(D.codeLabel || '');
    const d = { title: D.title, sub: D.sub || '', status: D.status, ...this.st(D.k), hasNote: !!D.note, note: D.note || '',
      facts: (D.facts || []).map(([k, v]) => ({ k, v })), hasCode: !!D.code, codeLabel: D.codeLabel || '', first: isErr ? lines[0] : lines.slice(0, 3).join(' ').replace(/\s+/g, ' '),
      cb: isErr ? '#FBD5D5' : 'var(--color-border, #DDE3EC)', cbg: isErr ? '#FEF6F6' : 'var(--neutral-25, #FAFBFD)', cc: isErr ? '#B7383C' : 'var(--ink-900, #071224)',
      view: () => this.setState({ modal: true, copied: false }),
      hasSegs: !!D.segs, segs: (D.segs || []).map((g) => ({ legend: g.legend, opts: g.opts.map(([v, t]) => { const on = (this.state[g.key] || g.opts[0][0]) === v; return { t, on: on ? 'true' : 'false', bg: on ? '#EAF1FE' : '#FFFFFF', c: on ? '#1450C9' : 'var(--ink-900, #071224)', pick: () => this.setState({ [g.key]: v }) }; }) })),
      hasAct: !!D.act, act: D.act || '' };
    const body = isErr ? lines.slice(1) : lines;
    const color = (s) => /^\s*File "/.test(s) ? '#8FB4FF' : /^\S.*(Error|Exception)\b/.test(s) ? '#FF8A80' : /^\s*(cause|last heartbeat):/.test(s) ? '#F5C26B' : '#E6EBF5';
    const md = { open: !!this.state.modal && !!D.code, close: () => this.setState({ modal: false }), title: (D.codeLabel || '') + ' · ' + D.title, sub: 'Run 7c41e09a · ' + (D.sub || ''),
      hasHead: isErr, head: isErr ? lines[0] : '', lines: body.map((t, n) => ({ n: String(n + 1), t: t || ' ', c: color(t) })), copyLabel: copied ? 'Copied' : 'Copy',
      copy: () => { const fb = () => { const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }; try { navigator.clipboard.writeText(code).catch(fb); } catch (e) { fb(); } this.setState({ copied: true }); } };
    const tabs = [['steps', 'Steps', STEPS.length], ['events', 'Events', EV.length], ['talk', 'Signals and queries', HS.length]].map(([k, t, n]) => {
      const on = tab === k; return { t, n: String(n), on: on ? 'true' : 'false', bc: on ? 'var(--color-primary, #1F63E8)' : 'transparent', fw: on ? 600 : 500, c: on ? 'var(--ink-900, #071224)' : 'var(--neutral-600, #51607B)',
        pick: () => this.setState({ tab: k, sel: k === 'steps' ? 2 : 0, copied: false }) }; });
    // Timeline: 11:00 to 11:35, now 11:29
    const mm = (s) => { const [h, m, x] = s.split(':').map(Number); return h * 60 + m + (x || 0) / 60; };
    const A = mm('11:00'), B = mm('11:35'), NOW = '11:29';
    const pct = (s) => ((mm(s) - A) / (B - A) * 100).toFixed(2) + '%';
    const C = { ok: '#16A34A', fail: '#DC2626', run: '#2563EB', idle: '#CBD5E1' };
    const LANES = [
      [0, [['11:02', '11:03:10', 'ok', '', 'fetch_since_cursor · done · 1m 10s']]],
      [1, [['11:03:10', '11:05:40', 'ok', '3 files', 'write_raw_to_s3 · fan-out 3 files · 2m 30s']]],
      [2, [['11:05:41', '11:09:41', 'fail', 'try 1', 'Try 1 · statement timeout'], ['11:10:11', '11:14:11', 'fail', 'try 2', 'Try 2 · statement timeout'], ['11:15:11', NOW, 'run', 'try 3', 'Try 3 · running']]],
      [3, []], [4, []],
    ];
    const ticks = []; for (let t = 0; t <= 35; t += 5) ticks.push('11:' + String(t).padStart(2, '0'));
    const tl = { range: '11:02:00 → now · 27m 14s', nowX: pct(NOW), nowT: NOW, h: (LANES.length * 28 + 20) + 'px',
      legend: [['Done', C.ok], ['Failed try', C.fail], ['Running', C.run], ['Waiting', C.idle]].map(([t, c]) => ({ t, c })),
      ticks: ticks.filter((_, i) => i % 2 === 0).map((t) => ({ t, x: pct(t) })), grid: ticks.map((t) => ({ x: pct(t) })),
      lanes: LANES.map(([i, segs]) => { const s = STEPS[i]; const on = tab === 'steps' && sel === i; return { name: s[0], dot: this.st(s[2]).td, fw: on ? 700 : 400, bg: on ? '#F5F8FF' : 'transparent',
        pick: () => this.setState({ tab: 'steps', sel: i, copied: false }),
        segs: segs.map(([a, b, k, label, tip]) => ({ x: pct(a), w: 'calc(' + ((mm(b) - mm(a)) / (B - A) * 100).toFixed(2) + '% - 1px)', c: C[k], cls: k === 'run' ? 'tl-run' : '', label, tip })) }; }) };
    const ACT = { rerun: ['Re-run from failed step', 'Starts again from copy_into_snowflake. Earlier steps keep their results.', false],
      cancel: ['Cancel run', 'Stops at a safe point; no more tries. Files in S3 stay. The next run picks up from the same cursor.', false],
      stop: ['Terminate', 'Ends the run at once, without clean-up. Use only if cancel does not work.', true] };
    const ac = ACT[this.state.act];
    const P = this.state.pk === 'a' ? { title: ac[0], sub: 'Run 7c41e09a · ingest_intercom', tone: ac[2] ? 'fail' : 'info', note: ac[1], reason: 'Why, e.g. OPS-123', primary: ac[0], danger: ac[2] } : null;
    const open = (a) => () => this.setState({ act: a, pk: 'a' });
    const st = this.st('run');
    const r = { job: 'ingest_intercom', id: '7c41e09a', status: 'Retrying', tc: st.tc, tb: st.tb, td: st.td,
      temporal: 'http://localhost:8080/namespaces/data-prod/workflows/asset-job-ingest_intercom-7c41e09a/7c41e09a/history', trace: 'http://localhost:16686/trace/4bf92f35577b34da',
      rerun: open('rerun'), cancel: open('cancel'), terminate: open('stop'),
      meta: [['Started', '11:02:00', 1], ['Duration', '27m 14s', 1], ['Trigger', 'Schedule, hourly'], ['Asset', 'RAW.INTERCOM.CONVERSATIONS', 1], ['Code', 'v42 (pinned)', 1], ['Task queue', 'ingest-api', 1], ['Priority', 'High']]
        .map(([k, v, m]) => ({ k, v, ff: m ? mono : 'inherit' })) };
    return { L, nl, nav, md, h: { gate: "url('./img/gate.jpg')" }, r, tl, tabs, list, d, p: this.panel(P) };
  }
}
RunDetail.nav = 'runs';
RunDetail.hero = 'runs';
