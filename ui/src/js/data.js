/* Sample data shared by both design explorations, so the two designs show identical content.
   Same sample data as the coded UI (ui/src/screens). Times are UTC, 16 Dec. */
window.DF = {
  env: { name: 'data-prod', temporal: '1.32', user: 'Aman', team: 'Data platform', now: '11:30', date: '16 Dec' },
  stats: { jobs: 132, assets: 1322, runs24h: 3412, failed24h: 7, attention: 9, checksFailed: 1, late: 8, credits: 214, creditsAvg: 205 },
  // runs per hour, last 24 h: [ok, failed]
  hourly: [[118,1],[121,0],[130,0],[126,1],[119,0],[112,0],[104,2],[132,0],[148,0],[156,1],[151,0],[149,0],
           [144,0],[152,0],[158,1],[150,0],[147,0],[143,0],[139,0],[141,0],[136,0],[129,0],[133,0],[96,0]],
  attention: [
    { k: 'wait', status: 'Waiting for you', title: 'ingest_salesforce wants your OK', meta: 'Run 1d77b2e0 paused before loading 2.3M rows, 10 times the usual', go: 'runs' },
    { k: 'warn', status: 'At risk', title: 'SEMANTIC.REVENUE.ARR_DAILY may be late', meta: 'Freshness check: ready by 12:00, predicted 12:20', go: 'asset' },
    { k: 'fail', status: 'Failed', title: 'CLEAN.CXSMAPI.SUBSCRIPTIONS', meta: 'Check arr_non_negative failed at 10:18', go: 'asset' },
    { k: 'run', status: 'Retrying', title: 'RAW.INTERCOM.CONVERSATIONS', meta: 'Run 7c41e09a is on attempt 3 of 5', go: 'run' },
    { k: 'warn', status: 'Late', title: 'RAW.GAINSIGHT_PX.EVENTS', meta: 'Last data at 06:31, expected every 3 hours', go: 'jobs' },
    { k: 'warn', status: 'Due now', title: 'OpenMetadata ingestion bot token', meta: 'Credential rotation was due on 14 Dec', go: 'jobs' },
  ],
  jobs: [
    { name: 'ingest_cxsmapi',      kind: 'Ingestion',  k: 'fail', status: 'Failed',    last: '10:18', next: '12:00', queue: 'ingest-api', tier: 1, credits: 22, trigger: 'Hourly', writes: 'RAW.CXSMAPI',      note: 'Loaded RAW, then the CLEAN check arr_non_negative failed on 12 rows.' },
    { name: 'ingest_gainsight_px', kind: 'Ingestion',  k: 'warn', status: 'Late',      last: '06:31', next: 'On new files', queue: 'ingest-files', tier: 2, credits: 9, trigger: 'Sensor: new files in S3', writes: 'RAW.GAINSIGHT_PX', note: 'No new Gainsight files since 06:31.' },
    { name: 'ingest_intercom',     kind: 'Ingestion',  k: 'run',  status: 'Retrying',  last: '11:02', next: '11:00', queue: 'ingest-api', tier: 2, credits: 17, trigger: 'Hourly', writes: 'RAW.INTERCOM',     note: 'Retrying after two Snowflake statement timeouts. Try 3 is running.' },
    { name: 'dbt_semantic',        kind: 'dbt',        k: 'run',  status: 'Running',   last: '11:09', next: 'After CLEAN', queue: 'dbt', tier: 1, credits: 44, trigger: 'After CLEAN updates', writes: 'SEMANTIC', note: 'Each model waits for all of its CLEAN parents.' },
    { name: 'ingest_clari',        kind: 'Ingestion',  k: 'idle', status: 'Paused',    last: '10:55', next: 'Paused', queue: 'ingest-api', tier: 2, credits: 4, trigger: 'Hourly', writes: 'RAW.CLARI',        note: 'Paused at 10:55 by Aman: Clari API outage.' },
    { name: 'ingest_salesforce',   kind: 'Ingestion',  k: 'ok',   status: 'Succeeded', last: '11:00', next: '12:00', queue: 'ingest-api', tier: 1, credits: 38, trigger: 'Hourly', writes: 'RAW.SALESFORCE',  note: 'Loads 14 tables with dlt, merge on Id.' },
    { name: 'ingest_cloud_api',    kind: 'Ingestion',  k: 'ok',   status: 'Succeeded', last: '11:15', next: '11:15', queue: 'ingest-api', tier: 2, credits: 61, trigger: 'Every 15 min', writes: 'RAW.CLOUD_API',  note: 'Replay test missing for v42.' },
    { name: 'ingest_toggl',        kind: 'Ingestion',  k: 'ok',   status: 'Succeeded', last: '03:00', next: 'Tomorrow 03:00', queue: 'ingest-api', tier: 3, credits: 2, trigger: 'Daily', writes: 'RAW.TOGGL', note: 'Business days only.' },
    { name: 'check_worker_health', kind: 'Operations', k: 'ok',   status: 'Succeeded', last: '11:15', next: '11:30', queue: 'ops', tier: 1, credits: 0, trigger: 'Every 15 min', writes: '—', note: 'Alerts if a task queue has no live workers.' },
    { name: 'apply_retention',     kind: 'Operations', k: 'ok',   status: 'Succeeded', last: '1 Dec', next: '1 Jan', queue: 'ops', tier: 2, credits: 3, trigger: 'Monthly', writes: '—', note: 'Deletes rows past each retention policy. Dry run first.' },
  ],
  run: {
    id: '7c41e09a', job: 'ingest_intercom', k: 'run', status: 'Retrying', started: '11:02:00', duration: '27m 14s',
    trigger: 'Schedule, hourly', asset: 'RAW.INTERCOM.CONVERSATIONS', code: 'v42 (pinned)', queue: 'ingest-api', priority: 'High',
    axis: { from: '11:00', to: '11:30', min: 30 },
    steps: [
      { name: 'fetch_since_cursor',  type: 'Activity', k: 'ok',   status: 'Done',    start: '11:02:00', dur: '1m 10s', tries: '1',    seg: [[2, 3.2, 'ok']] },
      { name: 'write_raw_to_s3',     type: 'Fan-out',  k: 'ok',   status: 'Done',    start: '11:03:10', dur: '2m 30s', tries: '1',    seg: [[3.2, 5.7, 'ok']] },
      { name: 'copy_into_snowflake', type: 'Activity', k: 'run',  status: 'Retrying',start: '11:05:41', dur: '23m 11s',tries: '3 of 5', seg: [[5.7, 9.7, 'fail', 'try 1'], [10.2, 14.2, 'fail', 'try 2'], [15, 29, 'run', 'try 3']] },
      { name: 'merge_into_raw',      type: 'Activity', k: 'idle', status: 'Waiting', start: '—', dur: '—', tries: '—', seg: [] },
      { name: 'emit_lineage',        type: 'Activity', k: 'idle', status: 'Waiting', start: '—', dur: '—', tries: '—', seg: [] },
      { name: 'on_success: run_dbt', type: 'Hook',     k: 'idle', status: 'If succeeds', start: '—', dur: '—', tries: '—', seg: [] },
      { name: 'on_failure: alert',   type: 'Hook',     k: 'idle', status: 'If fails',    start: '—', dur: '—', tries: '—', seg: [] },
      { name: 'finally: release_slot', type: 'Hook',   k: 'idle', status: 'Always',      start: '—', dur: '—', tries: '—', seg: [] },
    ],
    selected: { name: 'copy_into_snowflake', note: 'Tries 1 and 2 hit the Snowflake statement timeout. Try 3 is running.',
      facts: [['Retry policy', 'backoff 30 s to 5 min'], ['Last heartbeat', '11:28:52 · 2.1M of 4.2M rows'], ['Timeout per try', '4 minutes'], ['Warehouse', 'LOAD_M (from try 3)'], ['Worker', 'ingest-api-7f9c']],
      error: 'ActivityError: copy_into_snowflake failed (attempt 2): SnowflakeProgrammingError 000630: Statement reached its statement or warehouse timeout of 240 second(s) and was canceled.' },
  },
  asset: {
    name: 'SEMANTIC.CUSTOMER.CUSTOMER_360', sub: 'Joins Salesforce accounts, CXSMAPI subscriptions, Cloud API organizations and Intercom contacts.',
    k: 'run', status: 'Building', owner: 'data-platform', rows: '1.84M', built: '11:09', freshness: 'Ready by 07:00 · met today at 06:58',
    lineage: [
      { src: 'Salesforce', job: 'ingest_salesforce', raw: 'RAW.SALESFORCE.ACCOUNT', clean: 'CLEAN.SALESFORCE.ACCOUNT', k: 'ok' },
      { src: 'CXSMAPI (internal)', job: 'ingest_cxsmapi', raw: 'RAW.CXSMAPI.SUBSCRIPTIONS', clean: 'CLEAN.CXSMAPI.SUBSCRIPTIONS', k: 'fail' },
      { src: 'Cloud API (internal)', job: 'ingest_cloud_api', raw: 'RAW.CLOUD_API.ORGANIZATIONS', clean: 'CLEAN.CLOUD_API.ORGANIZATIONS', k: 'ok' },
      { src: 'Intercom', job: 'ingest_intercom', raw: 'RAW.INTERCOM.CONTACTS', clean: 'CLEAN.INTERCOM.CONTACTS', k: 'run' },
    ],
    // 90 daily partitions, 18 Sep to 16 Dec: ok / run / fail / idle(missing)
    partKind: (i) => (i === 41 || i === 63 ? 'fail' : i >= 31 && i <= 34 ? 'run' : i >= 35 && i <= 83 ? 'idle' : 'ok'),
    checks: [
      { name: 'unique_customer_id',   meta: 'Blocking · 0 duplicates in 1.84M rows', k: 'ok', status: 'Passed' },
      { name: 'not_null_customer_id', meta: 'Blocking · 0 nulls', k: 'ok', status: 'Passed' },
      { name: 'fresh_by_0700',        meta: 'Freshness · ready by 07:00 · met 29 of 30 days', k: 'ok', status: 'Met' },
    ],
    columns: [
      ['CUSTOMER_ID', 'number', 'Key'], ['ACCOUNT_NAME', 'text', 'No tags'], ['ARR_USD', 'number(18,2)', 'Parent check failed'],
      ['PRIMARY_EMAIL', 'text · personal data', 'Masked'], ['FULL_NAME', 'text · personal data', 'Masked'],
    ],
  },
};
