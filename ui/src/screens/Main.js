class Main extends Base {
  init() {
    return { view: 'attention', ans: 'ok' };
  }
  data() {

    const v = this.state.view;
    const vals = [136, 128, 131, 142, 120, 112, 150, 138, 122, 104, 96, 98, 106, 114, 130, 138, 160, 168, 172, 180, 166, 160, 172, 166];
    const fails = vals.map((x, i) => (i === 6 ? 3 : i === 22 ? 2 : i === 14 ? 2 : 0));
    const hr = (i) => String((12 + i) % 24).padStart(2, '0') + ':00';
    const rows = [
      { name: 'ingest_salesforce wants your OK', meta: 'Run 1d77b2e0 paused before loading 2.3M rows, 10 times the usual', k: 'warn', status: 'Waiting for you',
        p: { title: 'Load 2.3M rows into RAW.SALESFORCE.ACCOUNT?', sub: 'Run 1d77b2e0, ingest_salesforce', k: 'warn', status: 'Waiting for you', tone: 'warn',
          note: this.state.ans === 'ok' ? 'The run loads all 2.3M rows and carries on.' : 'The run skips this load and ends. The next hourly run tries again.',
          facts: [['Rows', '2.3M'], ['Usually', 'About 230,000'], ['Waits until', '15:20, then skips'], ['Why it asks', 'Row count over 5 times usual']],
          segs: [{ legend: 'Your answer', key: 'ans', opts: [['ok', 'Load it'], ['no', 'Skip this load']] }], reason: 'For example: Salesforce re-sync after the merge', primary: 'Send answer' } },
      { name: 'SEMANTIC.REVENUE.ARR_DAILY may be late', meta: 'Freshness check: ready by 12:00, predicted 12:20', k: 'warn', status: 'At risk',
        p: { title: 'SEMANTIC.REVENUE.ARR_DAILY may be late', sub: 'Freshness check: ready by 12:00 on business days', k: 'warn', status: 'At risk', tone: 'warn',
          note: 'Held back by the failing check on CLEAN.CXSMAPI.SUBSCRIPTIONS. If the check passes by 11:50, it can still finish on time.',
          facts: [['Due', '12:00'], ['Predicted', '12:20'], ['Holding it back', 'CLEAN.CXSMAPI.SUBSCRIPTIONS'], ['Alert', '#data-alerts in Slack']], link: ['Checks', 'Open quality'] } },
      { name: 'CLEAN.CXSMAPI.SUBSCRIPTIONS', meta: 'Check arr_non_negative failed at 10:18', k: 'fail', status: 'Failed',
        p: { title: 'CLEAN.CXSMAPI.SUBSCRIPTIONS', sub: 'CLEAN table, built by dbt', k: 'fail', status: 'Check failed', tone: 'fail',
          note: 'arr_non_negative found 12 rows below zero. SEMANTIC.REVENUE.ARR_DAILY waits until this check passes.',
          facts: [['Check', 'arr_non_negative'], ['Failed at', '10:18 today'], ['Run', 'e21b74d0'], ['Waiting', 'ARR_DAILY']],
          link: ['Checks', 'Open quality'], primary: 'Run check again' } },
      { name: 'RAW.INTERCOM.CONVERSATIONS', meta: 'Run 7c41e09a is on attempt 3 of 5', k: 'run', status: 'Retrying',
        p: { title: 'RAW.INTERCOM.CONVERSATIONS', sub: 'RAW table, loaded by ingest_intercom every hour', k: 'run', status: 'Retrying',
          note: 'Copy into Snowflake timed out twice. Attempt 3 is running on a Medium warehouse.',
          facts: [['Run', '7c41e09a'], ['Started', '11:02'], ['Attempt', '3 of 5'], ['Conversations fetched', '4,212']], link: ['RunDetail', 'Open run'] } },
      { name: 'RAW.GAINSIGHT_PX.EVENTS', meta: 'Late: last data at 06:31, expected every 3 hours', k: 'warn', status: 'Late',
        p: { title: 'RAW.GAINSIGHT_PX.EVENTS', sub: 'RAW table, loaded from S3 files', k: 'warn', status: 'Late', tone: 'warn',
          note: 'No new files since 06:31. CLEAN.GAINSIGHT_PX.EVENTS and SEMANTIC.PRODUCT.USAGE_DAILY are late too.',
          facts: [['Last data', '06:31'], ['Expected', 'Every 3 hours'], ['Sensor', 'gainsight_px_new_files'], ['Owner', 'Data platform']], link: ['Assets', 'Open assets'] } },
      { name: 'OpenMetadata ingestion bot token', meta: 'Credential rotation was due on 14 Dec', k: 'warn', status: 'Due now',
        p: { title: 'OpenMetadata ingestion bot token', sub: 'Rotate it with the Credential rotation utility, on your machine', k: 'warn', status: 'Due now', tone: 'warn',
          note: 'It was due on 14 Dec. The current token keeps working until it expires on 13 Jan.',
          facts: [['Last rotated', '15 Sep'], ['Stores', '1Password, AWS DEV, AWS PROD']], link: ['CredentialRotation', 'Rotate it now'] } },
    ];
    return {
      title: 'Overview', sub: 'What needs you now across 132 jobs and 1,322 assets, 16 Dec at 11:30.',
      tiles: [['Runs, 24 hours', '3,412', '7 failed', 'ok'], ['Assets that need a look', '9 of 1,322', '1 failed check, 8 late or held', 'warn'], ['Snowflake credits today', '214', '7-day average 205', 'idle']],
      seg: { key: 'view', opts: [['attention', 'Needs attention 6'], ['runs', 'Runs today']] },
      card: v === 'attention'
        ? { kind: 'rows', title: 'Needs attention', note: 'Newest first', rows }
        : { kind: 'chart', title: 'Runs per hour', note: '3,412 runs, 7 failed', chart: { vals, fails, def: 22, axis: ['12:00 yesterday', '00:00', '11:00 today'],
            read: (i) => [hr(i), vals[i] + ' runs' + (fails[i] ? ', ' + fails[i] + ' failed' : ', none failed'), fails[i] ? 'fail' : 'ok'] } },
    };
  }
}
Main.nav = 'overview';
Main.hero = 'overview';
