/* Config for each list-style screen. Content matches the coded UI's sample data (ui/src/screens). */
(() => {
  const { lamp, runin, list, esc } = window.BX;
  const nm = (t) => `<span class="nm">${esc(t)}</span>`, mt = (t) => `<span class="meta">${esc(t)}</span>`, mn = (t) => `<span class="mn">${esc(t)}</span>`;
  const A = (h, t, cls = 'btn') => `<a class="${cls}" href="#${h}">${t}</a>`;
  const B = (t, cls = 'btn') => `<button class="${cls}">${t}</button>`;
  const all = (a) => ['All'].concat(a);
  const { D, S, I } = window.BX, G = D.gen, O = S.over;


  /* ---------------- Jobs ---------------- */
  const jobView = (j) => ({ ...j, ...(O.jobs[j.name] || {}) });
  const jobRows = (pred) => () => D.jobs.map(jobView).filter(pred).map((j) => {
    const base = D.jobs.find((x) => x.name === j.name), paused = j.k === 'idle' && j.status === 'Paused';
    return { id: j.name, k: j.k, q: [j.name, j.kind, j.trigger, j.writes, j.queue].join(' '), f: { kind: j.kind, tier: 'Tier ' + j.tier },
      c: [lamp(j.k, j.status), nm(j.name), window.BX.stripHtml(window.BX.strip(base)), mt(j.trigger), j.last, mt(j.next), j.credits],
      d: { title: j.name, sub: j.kind + ' · ' + j.trigger, k: j.k, status: j.status, say: paused && O.jobs[j.name] ? 'Paused by you. Runs in flight finish, no new runs start.' : j.note,
        html: `<div><div class="lab">Last 24 runs</div>${window.BX.stripHtml(window.BX.strip(base))}</div>`, facts: [['Writes', j.writes], ['Task queue', j.queue], ['Owner', 'data-platform · tier ' + j.tier], ['Retries', '3, backoff 30 s to 5 min'], ['Credits, 7 days', String(j.credits)],
          ['Must start within', '10 minutes'], ['Maximum run time', j.tier === 1 ? '30 minutes' : '2 hours'], ['Must finish by', j.tier === 1 ? '06:00 UTC' : '—'], ['If still running', 'Skip the tick'], ['Pause after', '3 failed runs'], ['Priority', j.tier === 1 ? 'High' : 'Normal']],
        acts: B(I('play', 13) + ' Run with config…', 'btn pri') + (paused ? B(I('play', 13) + ' Resume') : B(I('pause', 13) + ' Pause')) + B('Edit limits…') + A('runs', 'Runs') } };
  });
  const jobCols = [['Status', '110px'], ['Job', 'minmax(0,1.6fr)'], ['Last 24 runs', '160px'], ['Trigger', 'minmax(0,1fr)', '', '', 'd'], ['Last', '56px', 'r'], ['Next', '110px', 'r', 'meta', 'p'], ['Credits', '60px', 'r', '', 'p']];
  const jobFilters = [{ k: 'kind', l: 'Kind', o: all(['Ingestion', 'dbt', 'Operations']) }, { k: 'tier', l: 'Tier', o: all(['Tier 1', 'Tier 2', 'Tier 3']) }];
  const jobView2 = (title, note, pred) => ({ title, note, select: true, bulk: ['Run now…', 'Pause', 'Resume'], search: 'Search jobs', filters: jobFilters, cols: jobCols, rows: jobRows(pred), emptyTitle: 'No jobs here', empty: 'Jobs that match this view show up here.' });
  const needs = (j) => j.k === 'fail' || j.k === 'warn';
  list('jobs', { title: 'Jobs', noun: 'job', lede: 'Every job runs on one standard structure. The strip is each job’s last 24 runs, newest on the right.', acts: B('Add source') + B(I('play', 13) + ' Run job', 'btn pri'),
    tabs: [['all', 'All', () => D.jobs.length], ['bad', 'Needs a look', () => D.jobs.map(jobView).filter(needs).length], ['run', 'Running', () => D.jobs.map(jobView).filter((j) => j.k === 'run').length], ['idle', 'Paused', () => D.jobs.map(jobView).filter((j) => j.k === 'idle').length]],
    views: { all: jobView2('All jobs', 'every job', () => true), bad: jobView2('Needs a look', 'failed or late', needs), run: jobView2('Running', 'in flight now', (j) => j.k === 'run'), idle: jobView2('Paused', 'no new runs start', (j) => j.k === 'idle') } });

  /* ---------------- Runs ---------------- */
  const RUNS = [
    ['e21b74d0', 'ingest_cxsmapi', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'fail', 'Check failed', '10:18', '2m 05s', 'Schedule', 'arr_non_negative found 12 rows below zero. SEMANTIC.REVENUE.ARR_DAILY is held back.'],
    ['7c41e09a', 'ingest_intercom', 'RAW.INTERCOM.CONVERSATIONS', 'run', 'Retrying', '11:02', '27m so far', 'Schedule', 'Copy into Snowflake timed out twice. Attempt 3 of 5 is running.'],
    ['5aa07c6e', 'dbt_semantic', 'SEMANTIC.CUSTOMER.CUSTOMER_360, 20 Oct', 'run', 'Running', '11:00', '14m so far', 'Backfill bf-1042', 'One partition of backfill bf-1042.'],
    ['c7a19e55', 'ingest_cloud_api', 'RAW.CLOUD_API, 3 tables', 'ok', 'Succeeded', '11:15', '6m 30s', 'Schedule', ''],
    ['3fd0a8c1', 'dbt_semantic', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'ok', 'Succeeded', '11:09', '3m 12s', 'After CLEAN updated', ''],
    ['b9a2f311', 'ingest_salesforce', 'RAW.SALESFORCE, 3 tables', 'ok', 'Succeeded', '11:00', '4m 48s', 'Schedule', ''],
    ['4e0d77a2', 'check_worker_health', '—', 'ok', 'Succeeded', '11:15', '0m 04s', 'Schedule', ''],
    ['2d9e0b13', 'ingest_gainsight_px', 'RAW.GAINSIGHT_PX.EVENTS', 'fail', 'Failed', 'Yesterday 18:00', '5m 00s', 'Sensor', 'Listing files in S3 timed out after 5 minutes.'],
    ['6b70c3e9', 'ingest_clari', 'RAW.CLARI.FORECAST', 'fail', 'Failed', 'Yesterday 18:00', '0m 41s', 'Schedule', 'Clari returned 503 on all 5 attempts.'],
  ].concat(G.runs);
  const runRows = RUNS.map(([id, job, what, k, status, at, took, trig, note]) => ({ id, k, q: [job, what, id].join(' '), f: { status: status === 'Check failed' ? 'Failed' : status === 'Retrying' ? 'Running' : status, job },
    c: [lamp(k, status), nm(job), mt(what), mt(trig), at, took, mn(id)],
    d: { title: 'Run ' + id, sub: job + ' · ' + what, k, status, say: note, facts: [['Started', at], ['Duration', took], ['Trigger', trig], ['Workflow ID', job + '-' + id]],
      acts: A('run', 'Open run', 'btn pri') + (k === 'fail' ? B('Re-run from failed step') : k === 'run' ? B('Cancel run') : '') + '<a class="ext" href="#" onclick="return false">Temporal ' + window.BX.I('external', 13) + '</a>' } }));
  const BF = [['bf-1042', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'run', 'Running', 37, 90, 'Today, 08:40', '4', 'Aman'], ['bf-1041', 'SEMANTIC.REVENUE.ARR_DAILY', 'ok', 'Completed', 30, 30, 'Yesterday, 17:05', '8', 'Aman'],
    ['bf-1040', 'CLEAN.GAINSIGHT_PX.EVENTS', 'idle', 'Canceled', 7, 60, '14 Dec, 10:12', '2', 'Data platform team'], ['bf-1039', 'CLEAN.SALESFORCE.ACCOUNT', 'ok', 'Completed', 14, 14, '12 Dec, 09:30', '4', 'Aman']];
  list('runs', { title: 'Runs', lede: 'Every run is a Temporal workflow. Filter, open one, or act on many at once with a batch operation.', acts: A('timeline', 'Timeline') + B('New backfill', 'btn pri'),
    runin: ['<b>3,412</b> runs in 24 h', '<b>7</b> failed, latest at 10:18', '<b>18</b> running now, 4 from backfill bf-1042'], tabs: [['runs', 'Runs'], ['bf', 'Backfills', 1]],
    views: {
      runs: { title: 'Runs', note: 'newest problems first', select: true, bulk: ['Re-run from failed step', 'Cancel', 'Terminate'], search: 'Search by job, asset or run ID',
        filters: [{ k: 'status', l: 'Status', o: all(['Failed', 'Running', 'Succeeded']) }, { k: 'job', l: 'Job', o: all([...new Set(RUNS.map((r) => r[1]))]) }],
        cols: [['Status', '124px'], ['Job', 'minmax(0,1fr)'], ['Asset', 'minmax(0,1.4fr)'], ['Trigger', '150px', '', '', 'd'], ['Started', '112px'], ['Duration', '88px', 'r', '', 'p'], ['Run', '84px', 'r', '', 'dp']], rows: runRows },
      bf: { title: 'Backfills', note: 'a backfill is many runs, one per partition', search: 'Search backfills',
        cols: [['Status', '124px'], ['Backfill', '100px'], ['Asset', 'minmax(0,1.4fr)'], ['Partitions', '130px', 'r'], ['Started', '150px'], ['Parallel', '70px', 'r'], ['By', '160px']],
        rows: BF.map(([id, a, k, s, d, n, at, par, by]) => ({ id, q: id + a, f: {}, c: [lamp(k, s), mn(id), nm(a), d + ' of ' + n, at, par, by],
          d: { title: id, sub: a, k, status: s, say: k === 'run' ? 'Builds one partition per day, ' + par + ' at a time. Stopping keeps finished partitions.' : '', facts: [['Partitions', d + ' of ' + n], ['Started', at], ['Parallel', par], ['By', by]], acts: (k === 'run' ? B('Cancel backfill') : '') + A('assets', 'Open asset') } })) } } });

  /* ---------------- Alerts ---------------- */
  const SENT = [['ingest_cxsmapi failed', 'Check arr_non_negative', 'Slack, PagerDuty, Jira DATA-412', '10:19', 'fail', 'Open'], ['SEMANTIC.PRODUCT.USAGE_DAILY late', 'Freshness check failed', 'Slack and PagerDuty', '08:01', 'warn', 'Acknowledged'],
    ['ingest_intercom retrying', '3 alerts grouped into 1', 'Slack', '09:41', 'idle', 'Grouped'], ['check_worker_health recovered', 'PagerDuty incident resolved', 'Slack, PagerDuty', '05:47', 'ok', 'Resolved'],
    ['ingest_clari paused', 'Auto-paused after 3 failed runs in a row', 'Slack', 'Yesterday 18:12', 'ok', 'Resolved'], ['v43 smoke tests failed', '3 of 61 jobs failed in dev', 'Slack', 'Yesterday 11:20', 'warn', 'Acknowledged']];
  list('alerts', { title: 'Alerts', lede: 'What was sent and why. Switch Slack and PagerDuty per job on Jobs; channels live in Settings.',
    runin: ['<b>41</b> alerts in 7 days', '<b>6</b> paged on-call', '<b>1</b> open now', '<b>14</b> of 132 jobs page on failure'], tabs: [['sent', 'Sent', () => SENT.filter((x, i) => ((O.alerts['a' + i] || {}).status || x[5]) === 'Open').length + ' open'], ['rules', 'Rules', 4]],
    views: {
      sent: { title: 'Alerts sent', note: 'open first', search: 'Search alerts', filters: [{ k: 'st', l: 'Status', o: all(['Open', 'Acknowledged', 'Grouped', 'Resolved']) }, { k: 'ch', l: 'Channel', o: all(['Slack', 'PagerDuty', 'Jira']) }],
        cols: [['Status', '140px'], ['Alert', 'minmax(0,1.1fr)'], ['Reason', 'minmax(0,1fr)'], ['Sent to', 'minmax(0,1.2fr)'], ['Time', '110px', 'r']],
        rows: () => SENT.map(([t, why, to, at, k0, s0], i) => { const o = O.alerts['a' + i] || {}, k = o.k || k0, s = o.status || s0; return ({ id: 'a' + i, q: t + why, f: { st: s, ch: to.includes('PagerDuty') ? 'PagerDuty' : 'Slack' }, c: [lamp(k, s), nm(t), mt(why), mt(to), at],
          d: { title: t, sub: why, k, status: s, say: s === 'Open' ? 'Pages on-call every 30 minutes until acknowledged.' : s === 'Acknowledged' && o.status ? 'Acknowledged by you. Paging has stopped.' : '', facts: [['Sent', at], ['To', to], ['Rule', k0 === 'fail' ? 'Tier 1 failure' : 'Default']], acts: (s === 'Open' ? B('Acknowledge', 'btn pri') : '') + A('runs', 'Open run') } }); }) },
      rules: { title: 'Rules', note: 'who hears about what', cols: [['State', '90px'], ['When', 'minmax(0,1.3fr)'], ['Sends to', 'minmax(0,1fr)'], ['Applies to', 'minmax(0,1fr)']],
        rows: [['Job fails', 'Slack and PagerDuty', 'Tier 1 jobs'], ['Job fails', 'Slack', 'Tier 2 and 3 jobs'], ['Freshness predicted late', 'Slack', 'All assets with a deadline'], ['Freshness missed', 'Slack, PagerDuty and Jira', 'Tier 1 assets']]
          .map(([w, to, ap], i) => ({ id: 'r' + i, q: w, f: {}, c: [lamp('ok', 'On', true), nm(w), mt(to), mt(ap)], d: { title: w, sub: ap, k: 'ok', status: 'On', facts: [['Sends to', to], ['Applies to', ap], ['Grouping', 'Same job within 30 min becomes one alert']], acts: B('Edit rule', 'btn pri') + B('Turn off') } })) } } });

  /* ---------------- Assets ---------------- */
  const AS = [['CLEAN.CXSMAPI.SUBSCRIPTIONS', 'CLEAN', 'ingest_cxsmapi', 'updated 10:18', '412K', 'fail', 'Check failed', 'tier 1, revenue'], ['SEMANTIC.REVENUE.ARR_DAILY', 'SEMANTIC', 'dbt_semantic', 'updated 06:12', '96K', 'warn', 'Held back', 'tier 1, revenue'],
    ['RAW.GAINSIGHT_PX.EVENTS', 'RAW', 'ingest_gainsight_px', 'last file 06:31', '88M', 'warn', 'Late', 'product'], ['SEMANTIC.PRODUCT.USAGE_DAILY', 'SEMANTIC', 'dbt_semantic', 'updated 06:40', '1.2M', 'warn', 'Late', 'product'],
    ['SEMANTIC.CUSTOMER.CUSTOMER_360', 'SEMANTIC', 'dbt_semantic', 'building since 11:09', '1.84M', 'run', 'Building', 'tier 1, customer'], ['RAW.SALESFORCE.ACCOUNT', 'RAW', 'ingest_salesforce', 'updated 11:00', '2.3M', 'ok', 'Up to date', 'tier 1, sales'],
    ['CLEAN.SALESFORCE.ACCOUNT', 'CLEAN', 'dbt after ingest_salesforce', 'updated 11:06', '2.3M', 'ok', 'Up to date', 'tier 1, sales'], ['RAW.CLOUD_API.APPLICATIONS', 'RAW', 'ingest_cloud_api', 'updated 11:15', '41M', 'ok', 'Up to date', 'product']].concat(G.assets);
  const assetRows = AS.map(([n, ly, job, up, rows, k, s, tags], i) => ({ id: 'as' + i, k, q: n + job + tags, f: { layer: ly, status: s, source: job.replace('dbt after ', ''), tag: tags.split(', ').pop() },
    c: [lamp(k, s), nm(n), ly, mt(job), mt(up), rows, mt(tags)], d: { title: n, sub: ly + ' · ' + job, k, status: s, facts: [['Rows', rows], ['Updated', up], ['Tags', tags], ['Owner', 'data-platform']], acts: A('asset', 'Open asset', 'btn pri') + B('Materialize') } }));
  list('assets', { title: 'Assets', lede: 'Every table and model in Snowflake. RAW holds each source as loaded, CLEAN mirrors RAW table for table, SEMANTIC holds the joined models.',
    runin: ['<b>640</b> RAW tables from 118 jobs', '<b>640</b> CLEAN tables, 1 failed check, 3 late', '<b>42</b> SEMANTIC models, 2 held back or late'], tabs: [['all', 'All', () => assetRows.length], ['look', 'Need a look', () => assetRows.filter((r) => r.k !== 'ok').length]],
    views: { all: { title: 'All assets', note: 'problems first', select: true, bulk: ['Materialize', 'Add tag'], search: 'Search assets', filters: [{ k: 'layer', l: 'Layer', o: all(['RAW', 'CLEAN', 'SEMANTIC']) }, { k: 'tag', l: 'Tag', o: all(['revenue', 'product', 'customer', 'sales']) }],
        cols: [['Status', '112px'], ['Asset', 'minmax(0,2.2fr)'], ['Layer', '76px'], ['Source', 'minmax(0,1fr)', '', '', 'd'], ['Updated', '130px'], ['Rows', '60px', 'r', '', 'p'], ['Tags', '110px', '', '', 'dp']], rows: assetRows },
      look: { title: 'Need a look', note: 'failed, late or held back', search: 'Search', cols: [['Status', '112px'], ['Asset', 'minmax(0,2.2fr)'], ['Layer', '76px'], ['Source', 'minmax(0,1fr)', '', '', 'd'], ['Updated', '130px'], ['Rows', '60px', 'r', '', 'p'], ['Tags', '110px', '', '', 'dp']], rows: assetRows.filter((r) => r.k !== 'ok') } } });

  /* ---------------- Quality ---------------- */
  const CK = [['arr_non_negative', 'Test', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'Blocking', '10:18', 'fail', 'Failed', 'select * from CLEAN.CXSMAPI.SUBSCRIPTIONS\nwhere arr_usd < 0', '12 rows below zero. Holds back SEMANTIC.REVENUE.ARR_DAILY.'],
    ['row_count_within_5pct', 'Volume', 'CLEAN.GAINSIGHT_PX.EVENTS', 'Warning', '06:36', 'warn', 'Warning', '', 'Row count is 7.2% below the 7-day median.'], ['fresh_by_1200', 'Freshness', 'SEMANTIC.REVENUE.ARR_DAILY', 'Warning', '11:25', 'warn', 'At risk', '', 'Ready by 12:00, predicted 12:20.'],
    ['fresher_than_3h', 'Freshness', 'RAW.GAINSIGHT_PX.EVENTS', 'Warning', '11:25', 'warn', 'Warning', '', 'No new files since 06:31.'], ['gainsight_px_events v1', 'Contract', 'CLEAN.GAINSIGHT_PX.EVENTS', 'Warning', 'Every build', 'warn', 'At risk', '', 'Column session_id changed from number to text upstream.'],
    ['unique_customer_id', 'Test', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'Blocking', '11:09', 'ok', 'Passed', 'select customer_id, count(*)\nfrom SEMANTIC.CUSTOMER.CUSTOMER_360\ngroup by 1 having count(*) > 1', ''], ['not_null_customer_id', 'Test', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'Blocking', '11:09', 'ok', 'Passed', '', ''],
    ['fresh_by_0700', 'Freshness', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'Warning', '06:58', 'ok', 'Met', '', ''], ['row_count_within_5pct', 'Volume', 'CLEAN.SALESFORCE.ACCOUNT', 'Warning', '11:06', 'ok', 'Passed', '', '']].concat(G.checks);
  const ckRows = (set) => set.map(([n, ty, a, bl, at, k, s, sql, say], i) => ({ id: 'ck' + n + a, k, q: n + a, f: { type: ty, bl }, c: [lamp(k, s), nm(n), ty, mt(a), bl, at],
    d: { title: n, sub: ty + ' check on ' + a, k, status: s, say, facts: [['If it fails', bl === 'Blocking' ? 'Holds back assets below it' : 'Warns in Slack'], ['Last run', at]], code: sql, codeLabel: 'SQL it runs', acts: B('Run check', 'btn pri') + A('asset', 'Open asset') } }));
  const ckCols = [['Status', '110px'], ['Check', 'minmax(0,1.2fr)'], ['Type', '90px'], ['Asset', 'minmax(0,1.5fr)'], ['If it fails', '90px'], ['Last run', '100px', 'r']];
  list('quality', { title: 'Quality', lede: 'Every check in one list: tests, freshness (ready by a time), volume and data contracts. A failing blocking check or a breaking schema change holds back the assets below it.',
    runin: ['<b>2,134</b> of 2,140 checks passing', '<b>1</b> of 16 freshness checks at risk', '<b>1</b> schema change held'], tabs: [['all', 'All checks'], ['look', 'Need a look', 5], ['schema', 'Schema changes', '1 held']],
    views: { all: { title: 'All checks', search: 'Search checks', filters: [{ k: 'type', l: 'Type', o: all(['Test', 'Freshness', 'Volume', 'Contract']) }, { k: 'bl', l: 'If it fails', o: all(['Blocking', 'Warning']) }], cols: ckCols, rows: ckRows(CK) },
      look: { title: 'Checks that need a look', note: 'tests, freshness, volume and contracts', filters: [{ k: 'type', l: 'Type', o: all(['Test', 'Freshness', 'Volume', 'Contract']) }], cols: ckCols, rows: ckRows(CK.slice(0, 5)) },
      schema: { title: 'Schema changes', note: 'compared with the last loaded schema', cols: [['State', '110px'], ['Table', 'minmax(0,1.4fr)'], ['Change', 'minmax(0,1.4fr)'], ['Kind', '100px'], ['Seen', '100px', 'r']],
        rows: [{ id: 'sc1', k: 'warn', q: '', f: {}, c: [lamp('warn', 'Held'), nm('RAW.GAINSIGHT_PX.EVENTS'), mt('SESSION_ID changed from number to text'), 'Breaking', '06:31'], d: { title: 'RAW.GAINSIGHT_PX.EVENTS', sub: 'Schema change', k: 'warn', status: 'Held', say: 'Breaking change. The load is held so CLEAN does not break. Accept it to reload with the new type.', facts: [['Column', 'SESSION_ID'], ['Was', 'number(38,0)'], ['Now', 'text'], ['Seen', '06:31 in file events_0631.parquet']], acts: B('Accept change', 'btn pri') + B('Keep holding') } }] } } });

  /* ---------------- Governance ---------------- */
  const RT = [['RAW.CLOUD_API.APPLICATIONS', 'Keep 13 months by loaded_at', 'dry run: 4.2M rows would go', 'warn', 'Needs approval'], ['RAW.GAINSIGHT_PX.EVENTS', 'Keep 400 days by event_date', '1.1M rows removed 1 Dec', 'ok', 'Applied'],
    ['RAW.INTERCOM.CONVERSATIONS', 'Keep 7 years', 'legal hold until 30 Jun 2027', 'idle', 'On hold'], ['RAW.CXSMAPI.SUBSCRIPTIONS', 'Keep 7 years by start_date', 'nothing due', 'ok', 'Applied'], ['RAW.SALESFORCE.ACCOUNT', 'Keep 2 years after an account closes', '38K rows removed 1 Dec', 'ok', 'Applied'], ['RAW.TOGGL.TIME_ENTRIES', 'Keep 3 years', 'runs daily', 'ok', 'Applied']];
  const PII = [['SEMANTIC.CUSTOMER.CUSTOMER_360.PRIMARY_EMAIL', 'pii:email', 'Masked', 'ok', 'Masked'], ['SEMANTIC.CUSTOMER.CUSTOMER_360.FULL_NAME', 'pii:name', 'Masked', 'ok', 'Masked'], ['CLEAN.INTERCOM.CONTACTS.PHONE', 'pii:phone (detected)', 'Not masked', 'warn', 'To review'], ['CLEAN.SALESFORCE.USER.MOBILE', 'pii:phone (detected)', 'Not masked', 'warn', 'To review'], ['CLEAN.SALESFORCE.ACCOUNT.NAME', 'none', 'Open', 'ok', 'Not personal']];
  list('governance', { title: 'Governance', lede: 'Retention and personal data rules, applied by the framework to every table and synced to OpenMetadata. Tags and column lineage are on each asset.', acts: B('New retention policy', 'btn pri'),
    runin: ['<b>64</b> retention policies, 1 needs approval', '<b>318</b> personal data columns, 2 need review', '<b>1,316</b> of 1,322 tables have an owner', 'synced to OpenMetadata 11:30'], tabs: [['ret', 'Retention'], ['pii', 'Personal data', '2 to review']],
    views: { ret: { title: 'Retention policies', note: 'applied monthly, dry run first', search: 'Search policies', filters: [{ k: 's', l: 'Status', o: all(['Needs approval', 'Applied', 'On hold']) }],
        cols: [['Status', '140px'], ['Table', 'minmax(0,1.3fr)'], ['Rule', 'minmax(0,1.2fr)'], ['Last result', 'minmax(0,1.2fr)']],
        rows: RT.map(([t, r, res, k, s], i) => ({ id: 'rt' + i, q: t, f: { s }, c: [lamp(k, s), nm(t), mt(r), mt(res)], d: { title: t, sub: r, k, status: s, say: s === 'Needs approval' ? 'Dry run: 4.2M rows would be deleted. Nothing is deleted until you approve.' : '', facts: [['Rule', r], ['Result', res], ['Runs', 'Monthly, 1st at 03:00']], acts: (s === 'Needs approval' ? B('Approve and apply', 'btn pri') + B('Run dry run again') : B('Edit policy')) } })) },
      pii: { title: 'Personal data columns', note: 'detected by sampling, confirmed by you', search: 'Search columns', cols: [['Status', '140px'], ['Column', 'minmax(0,1.6fr)'], ['Tag', 'minmax(0,1fr)'], ['Policy', '110px']],
        rows: PII.map(([c, tag, pol, k, s], i) => ({ id: 'pi' + i, q: c, f: {}, c: [lamp(k, s), nm(c), mt(tag), pol], d: { title: c.split('.').pop(), sub: c.split('.').slice(0, 3).join('.'), k, status: s, say: s === 'To review' ? 'Looks like phone numbers in 96% of sampled rows. Confirm to tag and mask it.' : '', facts: [['Tag', tag], ['Policy', pol], ['Synced', 'OpenMetadata 11:30']], acts: s === 'To review' ? B('Confirm and mask', 'btn pri') + B('Not personal data') : B('Edit tag') } })) } } });

  /* ---------------- Workers ---------------- */
  list('workers', { title: 'Workers', lede: 'Where runs execute: task queues and their workers, deployments with smoke tests, and shared limits.',
    runin: ['<b>6</b> workers online on 3 task queues', '<b>134</b> tasks waiting, 120 are backfill', 'latest deploy <b>v43</b> held at 10%, 3 smoke tests failed'], tabs: [['q', 'Task queues', 3], ['v', 'Deployments', 3], ['l', 'Limits', 3]],
    views: { q: { title: 'Task queues', note: '6 workers online', cols: [['Status', '120px'], ['Queue', '140px'], ['Workers', '100px'], ['Waiting', '100px', 'r'], ['Oldest waiting', 'minmax(0,1fr)', 'r']],
        rows: [['ingest', 'ok', 'Healthy', 3, 9, '40 seconds', 'ingest-api-7f9c, ingest-api-2b1d, ingest-bulk-c40e'], ['dbt', 'ok', 'Healthy', 2, 5, '12 seconds', 'dbt-91aa (v42), dbt-5e07 (v43)'], ['backfill', 'warn', 'Backed up', 1, 120, '6 minutes', 'backfill-3a7f']].map(([q, k, s, w, n, o, ws]) => ({ id: q, q, f: {}, c: [lamp(k, s), nm(q), w, n, o], d: { title: q, sub: 'Task queue', k, status: s, say: k === 'warn' ? 'One worker for 120 waiting tasks. Add a worker or lower backfill parallelism.' : '', facts: [['Workers', w + ' online'], ['Waiting', n + ' tasks'], ['Oldest', o]], items: ws.split(', ').map((x) => [x, 'ok', '']), itemsTitle: 'Workers', acts: B('Open in Temporal', 'btn pri') } })) },
      v: { title: 'Deployments', note: 'each deploy smoke-tests every job in dev, then ramps with Temporal worker versioning', cols: [['Status', '150px'], ['Version', '90px'], ['Deployed', 'minmax(0,1fr)'], ['Smoke tests', '120px', 'r'], ['Traffic', '90px', 'r']],
        rows: [['v43', 'warn', 'Ramp held at 10%', 'today 11:02 by Aman', '58 of 61', '10%'], ['v42', 'ok', 'Current', '12 Dec 15:40 by Neha', '61 of 61', '90%'], ['v41', 'idle', 'Draining', '5 Dec 09:12 by Neha', '60 of 60', '0%']].map(([v, k, s, at, sm, tr]) => ({ id: v, q: v, f: {}, c: [lamp(k, s), nm(v), mt(at), sm, tr],
          d: { title: 'Code version ' + v, sub: 'Worker deployment data-pipelines', k, status: s, say: v === 'v43' ? 'The ramp stops while smoke tests fail. Fix the 3 jobs, or roll back.' : '', facts: [['Deployed', at], ['Smoke tests', sm], ['Traffic', tr]], acts: v === 'v43' ? B('Ramp to 50%', 'btn pri') + B('Roll back to v42') : B('Open in Temporal') } })) },
      l: { title: 'Limits', note: 'shared slots and source rate limits', cols: [['Status', '110px'], ['Limit', '180px'], ['Now', 'minmax(0,1fr)'], ['Applies to', 'minmax(0,1.2fr)']],
        rows: [['snowflake_load', 'ok', '8 of 10 slots', 'all ingestion loads'], ['intercom_api', 'ok', '180 of 300 calls a minute', 'ingest_intercom'], ['clari_api', 'idle', '0 of 100 calls per 10 seconds', 'ingest_clari']].map(([n, k, now, ap]) => ({ id: n, q: n, f: {}, c: [lamp(k, k === 'ok' ? 'Healthy' : 'Idle'), nm(n), now, mt(ap)], d: { title: 'Limit: ' + n, sub: 'Shared limit', k, status: k === 'ok' ? 'Healthy' : 'Idle', facts: [['Now', now], ['Applies to', ap]], acts: B('Edit limit') } })) } } });

  /* ---------------- Utilities ---------------- */
  const CR = [['Snowflake SVC_INGEST key pair', 82, 90], ['Snowflake SVC_DBT key pair', 41, 90], ['Snowflake SVC_REPORTING access token', 77, 75], ['Salesforce connected app secret', 121, 180], ['Clari API token', 64, 90], ['CXSMAPI service token', 88, 75], ['OpenMetadata ingestion bot token', 93, 90], ['AWS s3-ingest access key', 15, 90], ['Postgres temporal_app login', 59, 90], ['Control plane TLS certificate', 301, 365]];
  list('utilities', { title: 'Utilities', lede: 'Tools that run only on your machine, with your own sign-ins to 1Password and AWS. Nothing runs on shared workers.',
    runin: ['local runner <b>on</b>, listens on this machine only', '<b>126</b> credentials, 9 due in 14 days', '<b>3</b> stores: 1Password, AWS DEV, AWS PROD'], tabs: [['u', 'Utilities', 2], ['c', 'Credentials', 126]],
    views: { u: { title: 'Utilities', note: 'each utility has its own screen', cols: [['Status', '120px'], ['Utility', 'minmax(0,1fr)'], ['What it does', 'minmax(0,2fr)'], ['Last run', '170px']],
        rows: [{ id: 'cr', q: '', f: {}, c: [lamp('warn', '9 due'), nm('Credential rotation'), mt('Rotate any credential in 1Password and AWS Secrets Manager DEV and PROD'), 'Last run 2 Dec by Aman'], d: { title: 'Credential rotation', sub: 'Runs on this machine only', k: 'warn', status: '9 due', say: 'Values are made locally and never shown, logged or sent to Temporal.', facts: [['Stores', '1Password, AWS DEV, AWS PROD'], ['Last run', '2 Dec by Aman']], acts: A('cred', 'Open', 'btn pri') } },
          { id: 'ex', q: '', f: {}, c: [lamp('idle', 'Not built'), nm('Export Dagster run history'), mt('One-time export of old run history for the migration'), 'Next utility'], d: { title: 'Export Dagster run history', sub: 'One-time utility', k: 'idle', status: 'Not built yet', say: 'Next utility to build.', acts: '' } }] },
      c: { title: 'Credentials', note: 'one registry, one screen', search: 'Search credentials', cols: [['Status', '110px'], ['Credential', 'minmax(0,1.6fr)'], ['Age', '90px', 'r'], ['Policy', '100px', 'r']],
        rows: CR.map(([n, age, pol], i) => { const due = age >= pol - 8; return { id: 'c' + i, q: n, f: {}, c: [lamp(due ? 'warn' : 'ok', due ? 'Due' : 'OK', true), nm(n), age + ' days', 'every ' + pol + ' d'], d: { title: n, sub: 'Credential', k: due ? 'warn' : 'ok', status: due ? 'Due' : 'OK', say: due ? 'Last rotated ' + age + ' days ago, policy every ' + pol + ' days.' : '', facts: [['Age', age + ' days'], ['Policy', 'every ' + pol + ' days']], acts: A('cred', 'Rotate…', 'btn pri') } }; }) } } });

  /* ---------------- Activity ---------------- */
  const LOG = [['2026-12-17 05:50:04Z', 'INFO', 'runs.rerun', 'actor=aman count=3 from=failed_step reason="Snowflake down 04:30-04:45Z" status=running done=1/3 batch=bulk-2026-12-17-0550'], ['2026-12-17 05:25:41Z', 'WARN', 'jobs.schedule.pause', 'actor=aman job=ingest_clari reason="Clari API outage"'],
    ['2026-12-17 05:10:12Z', 'INFO', 'workers.deployment.ramp', 'actor=neha version=v43 percent=10 reason="dbt 1.10 upgrade"'], ['2026-12-17 04:58:30Z', 'INFO', 'jobs.alerts.update', 'actor=aman job=ingest_cxsmapi pagerduty=on slack=on'],
    ['2026-12-17 04:20:03Z', 'ERROR', 'checks.fail', 'actor=system check=arr_non_negative asset=CLEAN.CXSMAPI.SUBSCRIPTIONS blocking=true run=e21b74d0'], ['2026-12-17 03:42:19Z', 'INFO', 'runs.cancel', 'actor=aman asset=SEMANTIC.REVENUE.PIPELINE_FORECAST count=4 reason="late web sessions data" status=done'],
    ['2026-12-17 01:06:55Z', 'WARN', 'governance.retention.hold', 'actor=priya table=RAW.INTERCOM.CONVERSATIONS until=2027-06-30 reason="legal hold"'], ['2026-12-16 13:10:27Z', 'INFO', 'utilities.credential.rotate', 'actor=aman credential=sf_svc_ingest type=keypair stores=1password,aws_dev,aws_prod test=passed']].concat(G.log);
  list('activity', { title: 'Activity', lede: 'One log for every action in the app, one line per event, times in UTC. Each action also carries your name and reason into Temporal.',
    runin: ['<b>9</b> events today by 2 people and the system', '<b>1</b> error: checks.fail', '<b>2</b> warnings: pause, retention hold'],
    views: { main: { title: 'Activity log', note: 'click a line for its fields', search: 'Search the log', filters: [{ k: 'lv', l: 'Level', o: all(['INFO', 'WARN', 'ERROR']) }, { k: 'ac', l: 'Actor', o: all(['aman', 'neha', 'priya', 'system']) }],
        cols: [['Time (UTC)', '168px'], ['Level', '56px'], ['Event  key=value ...', 'minmax(0,1fr)']],
        rows: LOG.map(([t, lv, ev, kv], i) => ({ id: 'l' + i, q: ev + kv, f: { lv, ac: (kv.match(/actor=(\w+)/) || [])[1] }, c: [`<span class="lg">${t}</span>`, `<span class="lv ${lv}">${lv}</span>`, `<span class="lg"><b style="color:var(--ink);font-weight:500">${esc(ev)}</b>  ${esc(kv)}</span>`],
          d: { title: ev, sub: t, k: lv === 'ERROR' ? 'fail' : lv === 'WARN' ? 'warn' : 'ok', status: lv, facts: kv.match(/(\w+)=("[^"]*"|\S+)/g).map((p) => { const [a, ...b] = p.split('='); return [a, b.join('=').replace(/"/g, '')]; }), acts: '' } })) } } });

  /* ---------------- Settings ---------------- */
  const CONN = [['Temporal server', 'temporal.internal:7233 · namespace data-prod · mTLS', 'ok', 'Connected'], ['Temporal UI', 'localhost:8080 · used by every "Open in Temporal UI" link', 'ok', 'Linked'], ['State database', 'Postgres · framework_state · read and write', 'ok', 'Connected'],
    ['Snowflake', 'Databases RAW, CLEAN and SEMANTIC · key pair from 1Password', 'ok', 'Connected'], ['OpenMetadata', 'Catalog · assets, columns, tags, owners and lineage pushed after each dbt build', 'ok', 'Synced 11:30'], ['1Password', 'Desktop app · asks before each use', 'ok', 'Ready']];
  const srow = (arr) => arr.map(([n, d, k, s], i) => ({ id: n, q: n, f: {}, c: [lamp(k, s), nm(n), mt(d)], d: { title: n, sub: d, k, status: s, facts: [['Secrets', 'From 1Password, resolved on the worker']], acts: B('Edit', 'btn pri') + B('Test connection') } }));
  list('setup', { title: 'Settings', lede: 'What the app connects to, how the data layers are named, and where alerts can go. Secrets always come from 1Password.',
    runin: ['Temporal <b>connected</b>, data-prod, server 1.32', 'Snowflake <b>connected</b>', '<b>3</b> alert channels'], tabs: [['c', 'Connections', 6], ['d', 'Data layers', 3], ['a', 'Alert channels', 3]],
    views: { c: { title: 'Connections', note: 'secrets come from 1Password', cols: [['Status', '140px'], ['Connection', '200px'], ['Detail', 'minmax(0,1fr)']], rows: srow(CONN) },
      d: { title: 'Data layers', note: 'how Snowflake is laid out', cols: [['Status', '110px'], ['Layer', '200px'], ['Rule', 'minmax(0,1fr)']], rows: srow([['RAW', 'One schema per source, tables exactly as loaded', 'ok', 'In use'], ['CLEAN', 'Mirrors RAW table for table, typed, built by dbt', 'ok', 'In use'], ['SEMANTIC', 'Joined models, schemas are free', 'ok', 'In use']]) },
      a: { title: 'Alert channels', note: 'where alerts can go', cols: [['Status', '110px'], ['Channel', '200px'], ['Target', 'minmax(0,1fr)']], rows: srow([['Slack', '#data-alerts · grouped within 30 minutes', 'ok', 'Connected'], ['PagerDuty', 'Service data-platform-prod · tier 1 failures', 'ok', 'Connected'], ['Jira', 'Project DATA · one issue per failed job', 'ok', 'Connected']]) } } });
})();
