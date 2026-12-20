class Jobs extends Base {
  init() {
    return { f: 'all', bk: 'sl', bv: 'on' };
  }
  data() {
    const M = this.model();
    const f = this.state.f;
    const on = (k, d) => this.isOn(k, d);
    const why = { fail: 'The last run loaded RAW.CXSMAPI, then the CLEAN check arr_non_negative failed on 12 rows.', run: 'The current run is retrying after two Intercom 429 rate-limit replies.', warn: 'No new Gainsight PX files have landed in S3 since 06:31.' };
    const tier = { ingest_salesforce: 1, ingest_cxsmapi: 1, ingest_cloud_api: 2, ingest_intercom: 2, ingest_gainsight_px: 2, ingest_clari: 2, ingest_toggl: 3 };
    const cr = { ingest_salesforce: 38, ingest_clari: 4, ingest_cxsmapi: 22, ingest_intercom: 17, ingest_toggl: 2, ingest_gainsight_px: 9, ingest_cloud_api: 61 };
    const J = M.S.map((s) => {
      const paused = s.job === 'ingest_clari';
      return { name: s.job, kind: 'ingest', k: paused ? 'idle' : s.k, status: paused ? 'Paused' : s.status, paused, trigger: s.job === 'ingest_gainsight_px' ? 'Sensor: new files in S3' : 'Schedule: ' + s.every.toLowerCase(),
        queue: s.queue, last: s.at, tier: tier[s.job], sl: true, pd: tier[s.job] === 1, cr: cr[s.job],
        note: paused ? 'Schedule paused at 10:55 by Aman: Clari API outage, waiting for their fix. No new runs start until it is resumed.' : why[s.k] || ('Loads ' + s.name + ' into RAW.' + s.schema + ' with ' + s.tool + '.'), s };
    });
    J.push({ name: 'dbt_semantic', kind: 'dbt', k: 'run', status: 'Running', trigger: 'After CLEAN updates', last: '11:09', queue: 'dbt', tier: 1, sl: true, pd: false, cr: 44,
      note: 'Builds SEMANTIC models. Each model waits for all of its CLEAN parents.' });
    [['apply_retention', 'Schedule: monthly, 1st at 03:00', 'ops', 'Deletes rows past each retention policy. Dry run first.', 2, true, false, 3],
      ['check_worker_health', 'Schedule: every 15 minutes', 'ops', 'Alerts if a task queue has no live workers.', 1, true, true, 0]]
      .forEach(([name, trigger, queue, note, t, sl, pd, c]) => J.push({ name, kind: 'ops', k: 'ok', status: 'Succeeded', trigger, last: name === 'apply_retention' ? '1 Dec' : '11:15', queue, tier: t, sl, pd, note, cr: c }));
    const label = { ingest: 'Ingestion', dbt: 'dbt', ops: 'Operations' };
    const next = { ingest_salesforce: '11:00', ingest_clari: 'Paused', ingest_cxsmapi: '12:00', ingest_intercom: '11:00', ingest_toggl: 'Tomorrow 03:00', ingest_gainsight_px: 'On new files', ingest_cloud_api: '11:15', dbt_semantic: 'After CLEAN', apply_retention: '1 Jan', check_worker_health: '11:30' };
    const short = { fail: 'Check arr_non_negative failed on 12 rows.', run: 'Retrying after 2 rate-limit errors.', warn: 'No new files since 06:31.' };
    // tdf check results per job (9 standards, checked at registration and in CI)
    const STD = { ingest_toggl: [['Freshness SLA', 'Missing']], ingest_cloud_api: [['Replay test', 'None for v42'], ['Payload size', '3.1 MB, limit 2 MB']] };
    const NSTD = 9;
    // Ingestion jobs are rows of the sources control table; one generic dlt job class runs each row.
    // Watermark = dlt incremental cursor per table, kept in the framework DB.
    const SRC = { ingest_salesforce: ['SystemModstamp', 'Merge on Id'], ingest_clari: ['updated_at', 'Merge on id', { FORECAST: 'full' }],
      ingest_cxsmapi: ['modified_at', 'Merge on id'], ingest_intercom: ['updated_at', 'Merge on id', { CONTACTS: 'run' }],
      ingest_toggl: ['at', 'Merge on id'], ingest_gainsight_px: ['file modified time', 'Append'], ingest_cloud_api: ['updated_at', 'Merge on id'] };
    const back = (t, n) => { const [h, m] = t.split(':').map(Number); const x = h * 60 + m - n; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
    const pick = J.filter((j) => f === 'all' || (f === 'fail' ? j.k === 'fail' || j.k === 'warn' : f === 'std' ? !!STD[j.name] : j.paused));
    const order = ['fail', 'warn', 'run', 'idle', 'ok'];
    const panels = {};
    const rows = pick.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).map((j) => {
      const s = j.s;
      const sched = j.trigger.startsWith('Schedule');
      const writes = s ? 'RAW.' + s.schema : j.kind === 'dbt' ? 'SEMANTIC' : '—';
      const toggles = [];
      if (s) toggles.push({ key: 'dbt_' + j.name, def: s.autoDef, label: 'Run dbt after load' });
      toggles.push({ key: 'sl_' + j.name, def: j.sl, label: 'Slack on failure' }, { key: 'pd_' + j.name, def: j.pd, label: 'PagerDuty on failure' });
      // Run now: a typed form generated from the job's config model (pydantic)
      const wk = 'wm_' + j.name, xk = 'wx_' + j.name;
      if (s) {
        const [cur, merge, odd] = SRC[j.name]; const o = odd || {};
        panels[wk] = { title: j.name, sub: 'Tables and watermarks', tone: 'info',
          facts: [['Defined in', 'sources table, row ' + s.schema.toLowerCase()], ['Connector', s.tool], ['Cursor', cur], ['Write', merge]],
          itemsTitle: s.tables.length + ' tables · loaded up to',
          items: s.tables.map((t, n) => o[t] === 'full' ? [t, 'Full reload', 'idle', true] : o[t] === 'run' ? [t, 'Loading', 'run', true]
            : [t, back(s.at, 2 + n * 3) + ' UTC', s.k === 'warn' ? 'warn' : 'ok', true]),
          primary: 'Reset watermark…', go: xk,
          ext2: ['Edit row (opens a PR)', 'https://github.com/raiaman15/temporal-data-framework/blob/main/config/sources.yaml'] };
        panels[xk] = { title: 'Reset watermark', sub: j.name, tone: 'warn',
          note: merge === 'Append' ? 'The next run reloads files changed after this point. Files already loaded are skipped by name.' : 'The next run reloads rows changed after this point. ' + merge + ', so nothing is duplicated.',
          segs: [{ legend: 'Tables', key: 'xt_' + j.name, def: 'all', opts: [['all', 'All ' + s.tables.length]].concat(s.tables.slice(0, 2).map((x) => [x, x])) },
                 { legend: 'Reload from', key: 'xf_' + j.name, def: 'd1', opts: [['d1', '1 day ago'], ['d7', '7 days ago'], ['all', 'Beginning']] }],
          reason: 'Required, e.g. OPS-123', primary: 'Reset watermark' };
      }
      const rk = 'run_' + j.name;
      panels[rk] = { title: 'Run ' + j.name, sub: 'Fields come from the job config', tone: 'info',
        segs: s ? [{ legend: 'Load', key: 'rm_' + j.name, def: 'inc', opts: [['inc', 'New data'], ['full', 'Full reload']] },
                   { legend: 'Tables', key: 'rt_' + j.name, def: 'all', opts: [['all', 'All ' + s.tables.length]].concat(s.tables.slice(0, 2).map((x) => [x, x])) }]
                : [{ legend: 'Mode', key: 'rm_' + j.name, def: 'normal', opts: [['normal', 'Normal'], ['dry', 'Dry run']] }],
        reason: 'Optional, e.g. OPS-123', primary: 'Start run' };
      return { name: j.name, k: j.k, status: j.status,
        tip: label[j.kind] + ' · ' + j.trigger.replace(/^Schedule: /, '') + ' · ' + writes + ' · queue ' + j.queue + ' · tier ' + j.tier + ' · data-platform' + (STD[j.name] ? ' · ' + STD[j.name].length + ' standard' + (STD[j.name].length > 1 ? 's' : '') + ' failing' : ''),
        cells: [j.last, j.paused ? 'Paused' : next[j.name], [String(j.cr), 'right']],
        p: { title: j.name, sub: label[j.kind] + ' · ' + j.trigger.replace(/^\w+: /, ''), k: j.k, status: j.status,
          tone: j.k === 'fail' ? 'fail' : 'warn', note: j.paused ? 'Auto-paused at 10:55 after 3 failed runs in a row.' : short[j.k],
          facts: [['Writes', writes], ['Owner', 'data-platform · tier ' + j.tier], ['Retries', '3, backoff 30 s to 5 min'], ['Credits, 7 days', String(j.cr)],
            ['If still running', j.kind === 'dbt' ? 'Queue one' : 'Skip new run'], ['Calendar', j.name === 'ingest_toggl' ? 'Business days' : 'Every day'],
            ['Auto-pause', 'After 3 failures'], ['Priority', j.tier === 1 ? 'High' : 'Normal']],
          segs: sched ? [{ legend: 'Schedule', key: 'ps_' + j.name, def: j.paused ? 'pause' : 'run', opts: [['run', 'On'], ['pause', 'Paused']] }] : [],
          itemsTitle: 'Standards · ' + (NSTD - (STD[j.name] || []).length) + ' of ' + NSTD + ' pass',
          items: (STD[j.name] || []).map(([n, why]) => [n + ': ' + why, 'Fails', 'fail']).concat([[STD[j.name] ? 'Others pass' : 'All pass · tdf check, deploy v42', 'Pass', 'ok']]),
          more: s ? ['Tables and watermarks', wk, String(s.tables.length)] : null,
          toggles, primary: 'Run now…', go: rk, link: ['Runs', 'Runs'],
          ext: ['Open in Temporal', sched ? '/schedules/' + j.name : '/workflows?query=' + encodeURIComponent('JobName="' + j.name + '"')] } };
    });
    const BK = { sl: 'Slack on failure', pd: 'PagerDuty on failure', dbt: 'Run dbt after load', ps: 'Schedule' };
    return {
      title: 'Jobs', panels,
      action: { label: 'Add source', p: { title: 'Add source', sub: 'One row in the sources table, no new code', tone: 'info',
        segs: [{ legend: 'Connector', key: 'as_c', def: 'rest', opts: [['rest', 'REST API'], ['sql', 'SQL database'], ['files', 'Files in S3']] },
               { legend: 'Load', key: 'as_l', def: 'inc', opts: [['inc', 'New data'], ['full', 'Full reload']] },
               { legend: 'Trigger', key: 'as_t', def: 'hour', opts: [['hour', 'Hourly'], ['day', 'Daily'], ['file', 'New files']] }],
        facts: [['Writes', 'RAW.<SOURCE>'], ['Then', 'CLEAN mirror by dbt'], ['Secrets', '1Password reference, resolved on the worker']],
        primary: 'Open PR' } },
      seg: { key: 'f', opts: [['all', 'All 132'], ['fail', 'Need a look 3'], ['paused', 'Paused 1'], ['std', 'Off standard 2']] },
      card: { kind: 'rows', cols: [['Job'], ['Last run'], ['Next run'], ['Credits 7d', 'right'], ['Status']], title: '', note: '', rows,
        total: f === 'all' ? 132 : rows.length, pagerNote: '',
        tools: { search: 'Search jobs', filters: [['Type', 'All'], ['Owner', 'All']],
          bulk: { label: 'Change many', p: { title: 'Change many jobs', sub: 'Jobs that match the current search and filters', tone: 'info',
            segs: [{ legend: 'Setting', key: 'bk', opts: [['sl', 'Slack'], ['pd', 'PagerDuty'], ['dbt', 'Auto dbt'], ['ps', 'Schedule']] },
              { legend: 'Set to', key: 'bv', opts: this.state.bk === 'ps' ? [['on', 'On'], ['off', 'Paused']] : [['on', 'On'], ['off', 'Off']] }],
            facts: [['Jobs', '132'], ['Change', BK[this.state.bk] + ': ' + (this.state.bv === 'on' ? 'on' : (this.state.bk === 'ps' ? 'paused' : 'off'))]],
            reason: 'Optional', primary: 'Review 132 jobs' } } } },
    };
  }
}
Jobs.nav = 'jobs';
Jobs.hero = 'jobs';
