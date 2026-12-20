/* Screens that close the Dagster gaps (docs/plan/dagster-parity.md): Automation, Sources, Approvals, Dead-letter queue, Lineage.
   Sample data only. Uses the same ledger engine as every other list screen. */
(() => {
  const { lamp, list, esc, I, shell, head, colour, S, BIND, V, strip, stripHtml, D } = window.BX;
  const nm = (t) => `<span class="nm">${esc(t)}</span>`, mt = (t) => `<span class="meta">${esc(t)}</span>`, mn = (t) => `<span class="mn">${esc(t)}</span>`;
  const B = (t, cls = 'btn') => `<button class="${cls}">${t}</button>`;
  const A = (h, t, cls = 'btn') => `<a class="${cls}" href="#${h}">${t}</a>`;
  const all = (a) => ['All'].concat(a);
  // Last 24 ticks of a schedule: same strip as jobs. Deterministic from the name; 'warn' is a skipped tick.
  const ticks = (name, last) => stripHtml(strip({ name, kind: 'Ingestion', k: last === 'warn' ? 'warn' : last === 'fail' ? 'fail' : 'ok' }));

  /* ---------------- Automation: schedules, sensors, calendars ---------------- */
  const SCH = [
    ['ingest_salesforce_hourly', 'ingest_salesforce', 'Every hour', '0 * * * *', '24x7', '12:00', 'ok', 'On', ''],
    ['ingest_cxsmapi_hourly', 'ingest_cxsmapi', 'Every hour', '0 * * * *', '24x7', '12:00', 'ok', 'On', ''],
    ['ingest_cloud_api_15m', 'ingest_cloud_api', 'Every 15 minutes', '*/15 * * * *', '24x7', '11:15', 'warn', 'On', 'The 11:00 tick was skipped: the run from 10:45 was still going and the overlap rule is Skip.'],
    ['ingest_intercom_hourly', 'ingest_intercom', 'Every hour', '0 * * * *', '24x7', '12:00', 'ok', 'On', ''],
    ['ingest_clari_hourly', 'ingest_clari', 'Every hour', '0 * * * *', '24x7', 'Paused', 'idle', 'Paused', 'Paused at 10:55 by Aman. Ticks are not created while paused, and are not caught up after Resume.'],
    ['ingest_toggl_daily', 'ingest_toggl', 'Business days at 03:00', '0 3 * * 1-5', 'Business days', 'Tomorrow 03:00', 'ok', 'On', ''],
    ['apply_retention_monthly', 'apply_retention', '1st of the month at 06:00', '0 6 1 * *', 'Month start', '1 Jan 06:00', 'ok', 'On', ''],
    ['dbt_quality_tests_daily', 'dbt_quality_tests', 'Every day at 08:00', '0 8 * * *', '24x7', 'Tomorrow 08:00', 'ok', 'On', ''],
    ['tag_raw_tables_daily', 'tag_raw_tables', 'Every day at 05:00', '0 5 * * *', '24x7', 'Tomorrow 05:00', 'ok', 'On', ''],
    ['state_store_cleanup_daily', 'state_store_cleanup', 'Every day at 04:00', '0 4 * * *', '24x7', 'Tomorrow 04:00', 'ok', 'On', ''],
    ['observe_okta_5m', 'observe_okta', 'Every 5 minutes', '*/5 * * * *', '24x7', '11:35', 'ok', 'On', ''],
    ['observe_okta_closeout', 'observe_okta', 'Every day at 00:00 to 00:30', '0-30 0 * * *', '24x7', 'Tomorrow 00:00', 'ok', 'On', ''],
    ['key_rotation_reminder', 'snowflake_key_rotation_reminder', '1st of the month at 09:00', '0 9 1 * *', 'Month start', '1 Jan 09:00', 'ok', 'On', ''],
  ];
  const SEN = [
    ['gainsight_px_new_files', 'warn', 'Late', 'File arrival', 's3://data-landing/gainsight-px/', 'ingest_gainsight_px', 'every 5 min', 'last_modified 06:31', 'No new file since 06:31. The file must arrive by 08:00, and it is 11:35.', 'Must arrive by 08:00 UTC'],
    ['clean_tables_updated', 'run', 'Running', 'Table updated', 'CLEAN.* (29 tables)', 'dbt_semantic', 'on each load', 'snapshot 8841', 'Starts each SEMANTIC model once all of its CLEAN parents have updated.', ''],
    ['post_deploy_smoke_test', 'ok', 'On', 'Event', 'Deploy of worker data-pipelines', 'smoke_test_all_jobs', 'on event', 'deploy v43', 'Runs every active job as a child run with a deadline per job, then posts a Jira summary.', ''],
    ['after_ingest_dbt', 'ok', 'On', 'Another job finishes', 'ingest_* jobs with dbt switched on', 'dbt_clean', 'on event', 'run 3fd0a8c1', 'Runs dbt for the tables that job just loaded. A per-job switch turns this off.', ''],
  ];
  const CAL = [
    ['24x7', 'Every day, every hour', 8, 'none'],
    ['Business days', 'Monday to Friday, without company holidays', 1, '25 Dec'],
    ['Month start', 'First calendar day of the month', 2, '1 Jan'],
    ['Month end', 'Last business day of the month', 0, '31 Dec'],
    ['Quarter close', 'Last 3 business days of March, June, September, December', 0, '29 Dec'],
  ];
  list('automation', { title: 'Automation', noun: 'schedule', lede: 'What starts runs without you: schedules on a calendar, sensors that watch for events, and the calendars they follow.',
    acts: B('New schedule', 'btn pri'),
    runin: ['<b>70</b> schedules, 68 on', '<b>4</b> sensors, 1 late', 'next tick <b>11:35</b> observe_okta_5m'],
    tabs: [['sch', 'Schedules', SCH.length], ['sen', 'Sensors', SEN.length], ['cal', 'Calendars', CAL.length]],
    views: {
      sch: { title: 'Schedules', note: 'each tick starts one run of its job', select: true, bulk: ['Pause schedule', 'Resume schedule'], search: 'Search schedules and jobs',
        filters: [{ k: 'st', l: 'State', o: all(['On', 'Paused']) }, { k: 'cal', l: 'Calendar', o: all(['24x7', 'Business days', 'Month start']) }],
        cols: [['State', '110px'], ['Schedule', 'minmax(0,1.5fr)'], ['Job', 'minmax(0,1fr)', '', '', 'dp'], ['Runs', 'minmax(0,1fr)', '', '', 'd'], ['Last 24 ticks', '160px', '', '', 'p'], ['Next tick', '120px', 'r']],
        rows: SCH.map(([n, job, words, cron, cal, next, k, st, say]) => ({ id: n, k, q: [n, job, words].join(' '), f: { st, cal },
          c: [lamp(k === 'warn' ? 'warn' : k, k === 'warn' ? 'Skipped last' : st), nm(n), mt(job), mt(words), ticks(n, k), mt(next)],
          d: { title: n, sub: 'Schedule · ' + job, k, status: k === 'warn' ? 'Last tick skipped' : st, say,
            facts: [['Job', job], ['Runs', words], ['Cron', cron], ['Time zone', 'UTC'], ['Calendar', cal], ['If still running', 'Skip the tick'], ['Missed ticks', 'Catch up 1 hour'], ['Next tick', next]],
            html: `<div><div class="lab">Last 24 ticks</div>${ticks(n, k)}</div>`,
            acts: B(I('play', 13) + ' Run tick now…', 'btn pri') + (st === 'Paused' ? B(I('play', 13) + ' Resume schedule') : B(I('pause', 13) + ' Pause schedule')) + B('Edit schedule…') + A('jobs', 'Job') } })) },
      sen: { title: 'Sensors', note: 'a sensor checks on its own interval and starts a run when something changed', search: 'Search sensors',
        filters: [{ k: 'type', l: 'Type', o: all(['File arrival', 'Table updated', 'Event', 'Another job finishes']) }],
        cols: [['State', '110px'], ['Sensor', 'minmax(0,1.2fr)'], ['Type', '160px', '', '', 'p'], ['Watches', 'minmax(0,1.4fr)', '', '', 'dp'], ['Starts', 'minmax(0,1fr)', '', '', 'd'], ['Checks', '110px', 'r', '', 'p']],
        rows: SEN.map(([n, k, s, type, watch, job, every, cur, say, by]) => ({ id: n, k, q: [n, type, watch, job].join(' '), f: { type },
          c: [lamp(k, s), nm(n), mt(type), mt(watch), mt(job), mt(every)],
          d: { title: n, sub: 'Sensor · ' + type, k, status: s, say, facts: [['Type', type], ['Watches', watch], ['Starts', job], ['Checks', every], ['Cursor', cur]].concat(by ? [['Deadline', by]] : []),
            acts: B(I('pause', 13) + ' Pause sensor') + B('Reset cursor…') + B('Why did it not run?') + A('jobs', 'Job') } })) },
      cal: { title: 'Calendars', note: 'a schedule follows one calendar; ticks on skipped days are not created', search: 'Search calendars',
        cols: [['State', '110px'], ['Calendar', 'minmax(0,1fr)'], ['Rule', 'minmax(0,2fr)', '', '', 'p'], ['Used by', '110px', 'r'], ['Next skipped day', '140px', 'r', '', 'p']],
        rows: CAL.map(([n, rule, used, skip]) => ({ id: n, q: n + ' ' + rule, f: {}, c: [lamp('ok', 'In use'), nm(n), mt(rule), used + ' schedules', mt(skip)],
          d: { title: n, sub: 'Calendar', k: 'ok', status: 'In use', facts: [['Rule', rule], ['Used by', used + ' schedules'], ['Next skipped day', skip], ['Time zone', 'UTC']], acts: B('Edit calendar…') } })) } } });

  /* ---------------- Sources: control table with incremental state ---------------- */
  const SRC = [
    ['salesforce', 'dlt', 'Merge on Id', 'SystemModstamp', 'ok', 'On time', 'ingest_salesforce', [['ACCOUNT', 'today 11:00'], ['OPPORTUNITY', 'today 11:00'], ['CONTACT', 'today 11:00'], ['…11 more', 'today 11:00']], 14],
    ['clari', 'dlt', 'Merge on id', 'updated_at', 'idle', 'Paused', 'ingest_clari', [['FORECAST', 'today 10:55'], ['OPPORTUNITIES', 'today 10:55']], 6],
    ['cxsmapi', 'Custom, base class', 'Replace by chunk', 'modified_at', 'fail', 'Held back', 'ingest_cxsmapi', [['SUBSCRIPTIONS', 'today 09:00 (not advanced)'], ['WORK_ORDERS', 'today 10:18']], 9],
    ['intercom', 'dlt', 'Merge on id', 'updated_at', 'run', 'Retrying', 'ingest_intercom', [['CONVERSATIONS', 'today 10:02'], ['CONTACTS', 'today 11:02']], 5],
    ['gainsight_px', 'dlt', 'Append', 'file last_modified', 'warn', 'Late', 'ingest_gainsight_px', [['EVENTS', 'today 06:31'], ['USERS', 'today 06:31']], 3],
    ['cloud_api', 'Custom, chunked', 'Append by id range', 'id', 'ok', 'On time', 'ingest_cloud_api', [['ENVIRONMENTS', 'id 8,114,203'], ['ORGANIZATIONS', 'id 412,880']], 3],
    ['toggl', 'dlt', 'Merge on id', 'at', 'ok', 'On time', 'ingest_toggl', [['TIME_ENTRIES', 'today 03:00']], 4],
  ];
  list('sources', { title: 'Sources', noun: 'source', lede: 'One row per source system. Each row becomes an ingestion job on the standard structure and loads into RAW exactly as received.',
    acts: B('Add source', 'btn pri'), runin: ['<b>' + SRC.length + '</b> sources, ' + SRC.reduce((a, s) => a + s[8], 0) + ' tables', '<b>1</b> watermark held back'],
    views: { main: { title: 'Sources', note: 'the watermark is the point each table is loaded up to', search: 'Search sources',
      filters: [{ k: 'loader', l: 'Loader', o: all(['dlt', 'Custom']) }],
      cols: [['State', '110px'], ['Source', 'minmax(0,1fr)'], ['Loader', '150px', '', '', 'dp'], ['Write mode', 'minmax(0,1fr)', '', '', 'dp'], ['Cursor column', 'minmax(0,1fr)', '', '', 'p'], ['Tables', '70px', 'r']],
      rows: SRC.map(([n, loader, mode, cur, k, s, job, tables, cnt]) => ({ id: n, k, q: [n, loader, job].join(' '), f: { loader: loader.startsWith('dlt') ? 'dlt' : 'Custom' }, c: [lamp(k, s), nm(n), mt(loader), mt(mode), mt(cur), cnt],
        d: { title: n, sub: 'Source · ' + loader, k, status: s, say: n === 'cxsmapi' ? 'SUBSCRIPTIONS stopped at 09:00 because the CLEAN check failed. The next run reloads from there, so nothing is lost.' : '',
          facts: [['Job', job], ['Loader', loader], ['Write mode', mode], ['Cursor column', cur], ['Tables', String(cnt)]], items: tables.map(([t, w]) => [t, k === 'fail' && t === 'SUBSCRIPTIONS' ? 'warn' : 'ok', 'loaded up to ' + w]), itemsTitle: 'Tables and watermarks',
          acts: B('Reset watermark…', 'btn pri') + B('Edit source…') + A('jobs', 'Job') } })) } } });

  /* ---------------- Approvals: runs and actions waiting for a person ---------------- */
  const APR = [
    ['a1', 'ingest_salesforce', 'Row count check', 'Load of 2.3M rows is 10 times the usual 230k. Approve to continue loading, or reject to stop the run.', 'Run 1d77b2e0', '11:20', '12h left'],
    ['a2', 'apply_retention', 'Dry run result', 'The dry run lists 41 tables and 2.1B rows past retention. Nothing is deleted until you approve.', 'Run 8c20f4aa', '09:05', '2h left'],
    ['a3', 'credential_rotation', 'Promote key', 'Snowflake SVC_DBT: new key tested on DEV. Approve to promote it on PROD.', 'Run 41e7c9b0', '10:40', '22h left'],
    ['a4', 'backfill bf-1043', 'Large backfill', '90 partitions of SEMANTIC.CUSTOMER.CUSTOMER_360, about 310 credits.', 'Backfill bf-1043', '11:31', '23h left'],
  ];
  list('approvals', { title: 'Approvals', noun: 'approval', lede: 'Runs that stopped on purpose and wait for a person. A wait that is not answered in time ends the run as failed.',
    runin: ['<b>' + APR.length + '</b> waiting for you', 'oldest since <b>09:05</b>', 'unanswered waits end the run as failed after the time left'],
    views: { main: { title: 'Waiting for you', note: 'approve or reject, the run continues or stops', select: true, bulk: ['Approve', 'Reject'], search: 'Search approvals',
      filters: [{ k: 'job', l: 'Job', o: all(APR.map((a) => a[1]))}],
      rows: () => APR.filter((a) => !S.over.att.has(a[0])).map(([id, job, kind, why, what, since, left]) => ({ id, k: 'wait', q: [job, kind, why].join(' '), f: { job }, c: [lamp('wait', 'Waiting'), nm(job), mt(kind), mt(why), since, mt(left)],
        d: { title: job, sub: kind + ' · ' + what, k: 'wait', status: 'Waiting for you', say: why, facts: [['Waiting since', since], ['Time left', left], ['What', what], ['If nobody answers', 'The run fails']],
          acts: B('Approve', 'btn pri') + B('Reject') + A('runs', 'Run') } })),
      cols: [['Status', '110px'], ['Job', 'minmax(0,1fr)'], ['Reason', '150px', '', '', 'p'], ['Detail', 'minmax(0,2fr)', '', '', 'dp'], ['Since', '70px', 'r'], ['Time left', '90px', 'r', '', 'p']],
      emptyTitle: 'Nothing is waiting for you', empty: 'Runs that need an approval show up here.' } } });

  /* ---------------- Dead-letter queue: records that could not be delivered ---------------- */
  const DLQ = [
    ['okta_system_log', 'warn', 'Retrying', 1204, '2 days', 'Observe returned 413: payload too large', 5, 'Records are kept as received. Replay sends them in smaller batches.'],
    ['cloudtrail', 'fail', 'Parked', 312, '6 hours', 'Observe returned 422: eventTime is not a timestamp', 5, 'Replay will fail again until the mapping is fixed.'],
    ['onepassword_events', 'fail', 'Parked', 41, '1 day', 'Observe returned 401: token expired', 5, 'Rotate the Observe token, then replay.'],
    ['guardduty', 'ok', 'Empty', 0, '', '', 0, ''],
  ];
  list('dlq', { title: 'Dead-letter queue', noun: 'stream', lede: 'Records the Observe forwarder could not deliver after every retry. They wait here, unchanged, until you replay or discard them.',
    runin: ['<b>1,557</b> records parked in 3 streams', 'retry sweep every <b>10 min</b>, last ran 11:20', 'oldest <b>2 days</b>'],
    views: { main: { title: 'Streams', note: 'one row per stream', select: true, bulk: ['Replay', 'Discard'], search: 'Search streams',
      filters: [{ k: 'st', l: 'State', o: all(['Parked', 'Retrying', 'Empty']) }],
      cols: [['State', '110px'], ['Stream', 'minmax(0,1fr)'], ['Records', '90px', 'r'], ['Oldest', '100px', 'r', '', 'p'], ['Last error', 'minmax(0,2fr)', '', '', 'dp']],
      rows: DLQ.map(([n, k, s, cnt, old, err, tries, say]) => ({ id: n, k, q: [n, err].join(' '), f: { st: s }, c: [lamp(k, s), nm(n), cnt.toLocaleString('en-US'), mt(old || '—'), mt(err || '—')],
        d: { title: n, sub: 'Dead-letter queue', k, status: s, say, facts: [['Records', cnt.toLocaleString('en-US')], ['Oldest', old || '—'], ['Attempts each', String(tries)], ['Last error', err || '—']],
          acts: cnt ? B('Replay…', 'btn pri') + B('Discard…') : '' } })) } } });

  /* ---------------- Lineage: every asset in one graph ---------------- */
  const LAYERS = ['Source', 'RAW', 'CLEAN', 'SEMANTIC'], X = [24, 270, 516, 762];
  const STR = { 'CXSMAPI.SUBSCRIPTIONS': { CLEAN: 'fail' }, 'INTERCOM.CONVERSATIONS': { RAW: 'run' }, 'GAINSIGHT_PX.EVENTS': { RAW: 'warn' }, 'REVENUE.ARR_DAILY': { SEMANTIC: 'warn' }, 'CUSTOMER.CUSTOMER_360': { SEMANTIC: 'run' } };
  const BASE = ['SALESFORCE.ACCOUNT', 'SALESFORCE.OPPORTUNITY', 'CLARI.FORECAST', 'CXSMAPI.SUBSCRIPTIONS', 'INTERCOM.CONVERSATIONS', 'GAINSIGHT_PX.EVENTS', 'CLOUD_API.ENVIRONMENTS'];
  const SEM = [['CUSTOMER.CUSTOMER_360', ['SALESFORCE.ACCOUNT', 'CXSMAPI.SUBSCRIPTIONS', 'INTERCOM.CONVERSATIONS', 'GAINSIGHT_PX.EVENTS']], ['REVENUE.ARR_DAILY', ['CXSMAPI.SUBSCRIPTIONS', 'SALESFORCE.OPPORTUNITY', 'CLARI.FORECAST']],
    ['PRODUCT.USAGE_DAILY', ['GAINSIGHT_PX.EVENTS', 'CLOUD_API.ENVIRONMENTS']], ['SUPPORT.CONVERSATION_FACTS', ['INTERCOM.CONVERSATIONS', 'SALESFORCE.ACCOUNT']]];
  const NODES = [], EDGES = [];
  BASE.forEach((b, i) => {
    const src = b.split('.')[0].toLowerCase(), st = (L) => (STR[b] || {})[L] || 'ok';
    NODES.push({ id: 's:' + b, layer: 0, label: src, k: 'ok', row: i, asset: false });
    NODES.push({ id: 'r:' + b, layer: 1, label: b, k: st('RAW'), row: i }); NODES.push({ id: 'c:' + b, layer: 2, label: b, k: st('CLEAN'), row: i });
    EDGES.push(['s:' + b, 'r:' + b], ['r:' + b, 'c:' + b]);
  });
  // Several RAW tables share one source system: draw one source node per system.
  const srcSeen = {}; NODES.filter((n) => n.layer === 0).forEach((n) => { if (srcSeen[n.label]) { EDGES.forEach((e) => { if (e[0] === n.id) e[0] = srcSeen[n.label]; }); n.drop = true; } else srcSeen[n.label] = n.id; });
  const keep = NODES.filter((n) => !n.drop); keep.filter((n) => n.layer === 0).forEach((n, i) => { n.row = i * 1.15 + 0.2; });
  SEM.forEach(([t, parents], i) => { const id = 'm:' + t, k = (STR[t] || {}).SEMANTIC || 'ok'; keep.push({ id, layer: 3, label: t, k, row: i * 1.7 + 0.4 }); parents.forEach((p) => EDGES.push(['c:' + p, id])); });
  const GN = Object.fromEntries(keep.map((n) => [n.id, n])), RH = 44, TOP = 54;
  const near = (id, dir) => { const out = new Set([id]), q = [id]; while (q.length) { const x = q.pop(); EDGES.forEach(([a, b]) => { const [f, t] = dir > 0 ? [a, b] : [b, a]; if (f === x && !out.has(t)) { out.add(t); q.push(t); } }); } return out; };
  const LS = { sel: '', q: '' };
  const COLS = { 'CUSTOMER.CUSTOMER_360': [['account_id', 'CLEAN.SALESFORCE.ACCOUNT.id'], ['arr', 'CLEAN.CXSMAPI.SUBSCRIPTIONS.arr'], ['open_tickets', 'CLEAN.INTERCOM.CONVERSATIONS.state'], ['last_seen_at', 'CLEAN.GAINSIGHT_PX.EVENTS.occurred_at']],
    'REVENUE.ARR_DAILY': [['day', 'CLEAN.CXSMAPI.SUBSCRIPTIONS.started_at'], ['arr', 'CLEAN.CXSMAPI.SUBSCRIPTIONS.arr'], ['pipeline', 'CLEAN.SALESFORCE.OPPORTUNITY.amount']] };
  function lineage() {
    const nodes = keep, q = LS.q.trim().toLowerCase(), sel = LS.sel && GN[LS.sel] ? LS.sel : '';
    const lit = sel ? new Set([...near(sel, 1), ...near(sel, -1)]) : null;
    const hit = (n) => (!q || n.label.toLowerCase().includes(q)) && (!lit || lit.has(n.id));
    const xy = (n) => [X[n.layer], TOP + n.row * RH];
    let g = LAYERS.map((l, i) => `<text class="hd" x="${X[i]}" y="22">${l}</text>`).join('');
    g += EDGES.map(([a, b]) => { const [ax, y1] = xy(GN[a]), [bx, y2] = xy(GN[b]), x1 = ax + 18 + GN[a].label.length * 7, x2 = bx - 9, on = lit && lit.has(a) && lit.has(b), dim = lit && !on;
      return `<path class="rail ${GN[b].k === 'fail' ? 'bad' : ''} ${dim ? 'dim' : ''} ${on ? 'on' : ''}" d="M${x1},${y1} C${x1 + (x2 - x1) * .55},${y1} ${x2 - (x2 - x1) * .55},${y2} ${x2},${y2}"/>`; }).join('');
    g += nodes.map((n) => { const [x, y] = xy(n), on = hit(n), c = `var(--${colour[n.k]})`;
      return `<g class="nd ${on ? '' : 'dim'} ${sel === n.id ? 'sel' : ''}" data-n="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${n.k}"><circle class="stn" cx="${x}" cy="${y}" r="5" stroke="${c}"/><text class="st" x="${x + 12}" y="${y + 4}">${esc(n.label)}</text></g>`; }).join('');
    const h = TOP + Math.max(...nodes.map((n) => n.row)) * RH + 30;
    const n = sel ? GN[sel] : null, up = n ? near(sel, -1).size - 1 : 0, down = n ? near(sel, 1).size - 1 : 0;
    const cols = n && COLS[n.label] ? COLS[n.label] : null;
    const bar = n ? `<div class="selbar">${lamp(n.k, '', true)}<b class="mn">${esc(n.layer ? LAYERS[n.layer] + '.' + n.label : n.label)}</b><span>${up} upstream</span><span>${down} downstream</span>${n.layer ? A('asset', 'Open asset') : ''}<button class="btn sm" data-keep data-lclear>Clear</button></div>` : `<div class="selbar quiet">Click an asset to follow its lineage up and down.</div>`;
    const colSec = cols ? `<section class="blk"><h2>Column lineage <small>${esc(n.label)}</small></h2>${cols.map(([c, from]) => `<div class="row" style="grid-template-columns:minmax(0,1fr) 28px minmax(0,2fr)"><span class="nm">${c}</span><span class="meta">←</span><span class="meta">${from}</span></div>`).join('')}</section>` : '';
    const inner = head('Lineage', 'Every asset and what it is built from. Events are emitted as OpenLineage, so the same graph shows up in OpenMetadata.', B('Export as OpenLineage…'), `<p class="runin"><span><b>${nodes.filter((x) => x.layer).length}</b> assets of 1,322 shown</span><span>group <b>by layer</b></span><span>emits to <b>OpenMetadata</b></span></p>`) +
      `<div class="tools"><label class="find">${I('search', 14)}<input id="lgq" placeholder="Find an asset in the graph" aria-label="Find an asset in the graph" value="${esc(LS.q)}"></label></div>` + bar +
      `<section class="blk" style="margin-top:8px"><svg class="map lg" viewBox="0 0 960 ${h}" width="100%" role="img" aria-label="Lineage graph">${g}</svg></section>` + colSec;
    return shell('Lineage', inner);
  }
  V.lineage = lineage;
  BIND.lineage = ($) => {
    $('[data-n]').forEach((el) => { const pick = () => { LS.sel = LS.sel === el.dataset.n ? '' : el.dataset.n; window.BX.render(); }; el.onclick = pick; el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }; });
    $('[data-lclear]').forEach((b) => b.onclick = () => { LS.sel = ''; window.BX.render(); });
    $('#lgq').forEach((i) => i.oninput = () => { LS.q = i.value; const p = i.selectionStart; window.BX.render(); const n = document.getElementById('lgq'); if (n) { n.focus(); n.setSelectionRange(p, p); } });
  };

  /* ---------------- Phase 3 and 4: Runs timeline, Run archive, Cost, Integrations, Forecast ---------------- */
  const hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  // Runs timeline: one lane per job, window 08:45 to 11:45, 'now' is 11:29. Minutes are counted from 08:45.
  const W0 = 180, NOW = 164, hm = (m) => { const t = 8 * 60 + 45 + Math.round(m); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
  const cadence = (t) => { if (t === 'Hourly') return 60; let m = /^Every (\d+) min/.exec(t); if (m) return +m[1]; m = /^Every (\d+) hours?/.exec(t); return m ? +m[1] * 60 : 0; };
  function laneRuns(j) {
    const h = hash(j.name), step = cadence(j.trigger) || (j.trigger.startsWith('Sensor') || j.trigger.startsWith('After') ? 60 : 0), out = [];
    if (!step) return j.name === 'ingest_toggl' || j.name === 'apply_retention' ? [] : [[(h % 40) + 20, (h % 40) + 24, 'ok']];
    for (let t = (h % step); t < NOW; t += step) { const d = Math.min(step - 2, 2 + (hash(j.name + t) % 6)); out.push([t, t + d, 'ok']); }
    const last = out[out.length - 1];
    if (last && (j.k === 'fail' || j.k === 'warn')) last[2] = j.k === 'fail' ? 'fail' : 'warn';
    if (j.k === 'run') out.push([NOW - 18, NOW, 'run']);
    return out;
  }
  V.timeline = () => {
    const jobs = D.jobs.filter((j) => laneRuns(j).length).slice(0, 24);
    const lanes = jobs.map((j) => `<div class="lane" data-j="${esc(j.name)}"><span class="nm">${lamp(j.k, '', true)}${esc(j.name)}<small>${esc(j.trigger)}</small></span><div class="track">${laneRuns(j).map(([a, b, k]) => `<span class="att" data-k="${k}" data-r title="${esc(j.name)} ${hm(a)} to ${hm(b)}" style="left:${(a / W0 * 100).toFixed(2)}%;width:${Math.max((b - a) / W0 * 100, .7).toFixed(2)}%"></span>`).join('')}</div><span class="out">${laneRuns(j).length} ${laneRuns(j).length === 1 ? 'run' : 'runs'}</span></div>`).join('');
    const inner = head('Runs timeline', 'Every job on one clock, the last three hours. Overlaps show where runs compete for slots; gaps show idle time.', A('runs', 'Back to Runs'),
      `<p class="runin"><span><b>${jobs.length}</b> of 132 jobs shown, problems first</span><span><b>3</b> failed or skipped</span><span>busiest <b>10:00 to 10:30</b>, 14 runs at once</span></p>`) +
      `<section class="blk"><h2>Last 3 hours <small>08:45 to 11:45 UTC · click a bar to open the run</small></h2><div class="disp"><div class="dhead"><span></span><div class="t"><span>08:45</span><span>09:45</span><span>10:45</span><span>11:45</span></div><span></span></div>${lanes}
      <div class="now" style="left:calc(232px + 8px + 12px + (100% - 232px - 150px - 16px - 24px) * ${(NOW / W0).toFixed(3)})"><b>11:29</b></div></div></section>`;
    return shell('<a href="#runs">Runs</a> / Timeline', inner);
  };
  BIND.timeline = ($) => { $('[data-r]').forEach((b) => b.onclick = () => { location.hash = 'run'; }); };

  // Run archive: a tab on Runs. Runs older than 30 days leave Temporal's visibility store and are searched here.
  const ARCH = [['9a3e51c0', 'ingest_salesforce', 'ok', 'Succeeded', '12 Nov 11:00', '4m 51s'], ['5be12d77', 'ingest_cxsmapi', 'fail', 'Failed', '9 Nov 10:18', '2m 02s'], ['c20a9f14', 'dbt_semantic', 'ok', 'Succeeded', '2 Nov 11:09', '3m 08s'], ['77de0a31', 'apply_retention', 'ok', 'Succeeded', '1 Nov 06:00', '41m 12s'], ['1f84bb92', 'ingest_clari', 'fail', 'Failed', '28 Oct 18:00', '0m 39s'], ['e3c1760a', 'ingest_intercom', 'ok', 'Succeeded', '21 Oct 11:00', '5m 40s']];
  BX_add('runs', 'arch', ['arch', 'Run archive', ARCH.length], { title: 'Run archive', note: 'runs older than 30 days, kept 365 days, read-only', search: 'Search by job or run ID',
    filters: [{ k: 'status', l: 'Status', o: all(['Succeeded', 'Failed']) }],
    cols: [['Status', '124px'], ['Job', 'minmax(0,1fr)'], ['Started', '150px'], ['Duration', '90px', 'r', '', 'p'], ['Run', '90px', 'r', '', 'dp']],
    rows: ARCH.map(([id, job, k, s, at, took]) => ({ id, k, q: job + ' ' + id, f: { status: s }, c: [lamp(k, s), nm(job), mt(at), took, mn(id)],
      d: { title: 'Run ' + id, sub: job + ' · archived', k, status: s, say: 'Kept as a Parquet file on S3 with its full event history. It cannot be re-run, only read.', facts: [['Started', at], ['Duration', took], ['Kept until', 'Oct 2027']], acts: B('Open event history', 'btn pri') + B('Download…') } })) });

  // Cost: a tab on Governance. Credits per job from Snowflake query tags.
  const COST = D.jobs.slice().sort((a, b) => b.credits - a.credits).filter((j) => j.credits).map((j, i) => [j.name, j.credits, [+12, -3, +40, +5, -8, +2, +1, 0, -2][i % 9], j.tier === 1 ? 50 : 20]);
  BX_add('governance', 'cost', ['cost', 'Cost', ''], { title: 'Cost per job', note: 'Snowflake credits, last 7 days, from query tags', search: 'Search jobs',
    filters: [{ k: 'b', l: 'Budget', o: all(['Over budget', 'Within budget']) }],
    cols: [['Status', '130px'], ['Job', 'minmax(0,1.2fr)'], ['Credits, 7 days', '120px', 'r'], ['vs last week', '110px', 'r', '', 'p'], ['Budget, 7 days', '120px', 'r', '', 'dp']],
    rows: COST.map(([n, c, d, budget]) => { const over = c > budget, k = over ? 'warn' : 'ok'; return { id: n, k, q: n, f: { b: over ? 'Over budget' : 'Within budget' }, c: [lamp(k, over ? 'Over budget' : 'Within budget'), nm(n), c, (d > 0 ? '+' : '') + d + '%', budget],
      d: { title: n, sub: 'Cost, last 7 days', k, status: over ? 'Over budget' : 'Within budget', say: over ? c + ' credits against a budget of ' + budget + '. The alert goes to the job owner.' : '', facts: [['Credits, 7 days', String(c)], ['Change', (d > 0 ? '+' : '') + d + '% vs last week'], ['Budget', budget + ' credits a week'], ['Warehouse', 'LOAD_M'], ['Most expensive run', 'Tue 03:00, ' + Math.max(1, Math.round(c / 9)) + ' credits']], acts: B('Edit budget…', 'btn pri') + A('jobs', 'Job') } }; }) });

  // Integrations: a tab on Settings.
  const INT = [['OpenLineage', 'Events to OpenMetadata, namespace data-prod, table and column level', 'ok', 'Emitting', [['Transport', 'HTTP to openmetadata:8585'], ['Namespace', 'data-prod'], ['Last event', '11:30'], ['Column lineage', 'On']]],
    ['OpenTelemetry', 'Traces, metrics and logs to the collector, 10% of traces sampled', 'ok', 'Connected', [['Collector', 'otel-collector:4317'], ['Sampling', '10% of runs, all failures'], ['Trace link', 'tempo/trace/{trace_id}']]],
    ['dbt', 'Project data-models, target prod, manifest read at 11:30', 'ok', 'Synced', [['Project', 'data-models'], ['Target', 'prod'], ['Per-source models', '29 of 29 mapped'], ['Semantic models', '14']]],
    ['OpenMetadata', 'Tags, owners and lineage synced every 10 minutes', 'warn', 'Token due', [['Sync', 'Every 10 minutes'], ['Bot token', 'Rotation due 14 Dec']]],
    ['Alert routing', 'Per-job Slack, PagerDuty and Jira switches, routes kept in AWS Secrets Manager', 'ok', 'In use', [['Default', 'Slack #data-alerts'], ['Tier 1', 'Slack and PagerDuty'], ['Jira', 'One issue per failed job']]]];
  BX_add('setup', 'int', ['int', 'Integrations', INT.length], { title: 'Integrations', note: 'what the framework talks to besides Temporal and Snowflake', cols: [['Status', '120px'], ['Integration', '180px'], ['Detail', 'minmax(0,1fr)', '', '', 'dp']],
    rows: INT.map(([n, dtl, k, s, facts]) => ({ id: n, k, q: n + ' ' + dtl, f: {}, c: [lamp(k, s), nm(n), mt(dtl)], d: { title: n, sub: 'Integration', k, status: s, facts: facts.concat([['Secrets', 'From 1Password, resolved on the worker']]), acts: B('Edit', 'btn pri') + B('Test connection') } })) });

  function BX_add(name, key, tab, view) { const cfg = window.BX.lists[name]; cfg.views[key] = view; cfg.tabs = (cfg.tabs || []).concat([tab]); }
})();
