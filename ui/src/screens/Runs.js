class Runs extends Base {
  init() {
    return { f: 'runs', br: 'fail', ba: 'reset', na: 'c360', nr: 'missing', nc: '4' };
  }
  data() {
    const R = [
      ['e21b74d0', 'ingest_cxsmapi', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'fail', 'Check failed', '10:18', '2m 05s', 'Schedule', 'arr_non_negative found 12 rows below zero. SEMANTIC.REVENUE.ARR_DAILY is held back.'],
      ['7c41e09a', 'ingest_intercom', 'RAW.INTERCOM.CONVERSATIONS', 'run', 'Retrying', '11:02', '27m so far', 'Schedule', 'Copy into Snowflake timed out twice. Attempt 3 of 5 is running.'],
      ['5aa07c6e', 'dbt_semantic', 'SEMANTIC.CUSTOMER.CUSTOMER_360, 20 Oct', 'run', 'Running', '11:00', '14m so far', 'Backfill bf-1042', 'One partition of backfill bf-1042.'],
      ['c7a19e55', 'ingest_cloud_api', 'RAW.CLOUD_API, 3 tables', 'ok', 'Succeeded', '11:15', '6m 30s', 'Schedule', ''],
      ['3fd0a8c1', 'dbt_semantic', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'ok', 'Succeeded', '11:09', '3m 12s', 'After CLEAN updated', ''],
      ['b9a2f311', 'ingest_salesforce', 'RAW.SALESFORCE, 3 tables', 'ok', 'Succeeded', '11:00', '4m 48s', 'Schedule', ''],
      ['2d9e0b13', 'ingest_gainsight_px', 'RAW.GAINSIGHT_PX.EVENTS', 'fail', 'Failed', 'Yesterday 18:00', '5m 00s', 'Sensor', 'Listing files in S3 timed out after 5 minutes.'],
      ['6b70c3e9', 'ingest_clari', 'RAW.CLARI.FORECAST', 'fail', 'Failed', 'Yesterday 18:00', '0m 41s', 'Schedule', 'Clari returned 503 on all 5 attempts.'],
    ];
    const B = [
      ['bf-1042', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'run', 'Running', 37, 90, 'Today, 08:40', '4', 'Aman'],
      ['bf-1041', 'SEMANTIC.REVENUE.ARR_DAILY', 'ok', 'Completed', 30, 30, 'Yesterday, 17:05', '8', 'Aman'],
      ['bf-1040', 'CLEAN.GAINSIGHT_PX.EVENTS', 'idle', 'Canceled', 7, 60, '14 Dec, 10:12', '2', 'Data platform team'],
      ['bf-1039', 'CLEAN.SALESFORCE.ACCOUNT', 'ok', 'Completed', 14, 14, '12 Dec, 09:30', '4', 'Aman'],
    ];
    const f = this.state.f;
    const BA = { reset: ['Re-run from failed step', 'Each run restarts from its failed step (Temporal reset). Earlier steps keep their results.'],
      cancel: ['Cancel runs', 'Runs stop at their next safe point and can clean up.'],
      stop: ['Terminate runs', 'Runs end at once without clean-up. Use it only when cancel does not work.'] };
    const ba = BA[this.state.ba];
    const n = this.state.br === 'fail' ? 7 : 4;
    const query = this.state.br === 'fail' ? 'ExecutionStatus = "Failed"\nAND StartTime > "2026-12-15T11:30:00Z"' : 'BackfillId = "bf-1042"\nAND ExecutionStatus = "Running"';
    let card;
    if (f === 'runs') {
      const rows = R.map(([id, job, what, k, status, at, took, trig, note]) => ({ name: job, meta: what + ' · ' + at + ' · ' + trig + ' · ' + id, k, status, lead: took,
        p: { title: 'Run ' + id, sub: job + ' · ' + what, k, status, tone: k === 'fail' ? 'fail' : 'info', note,
          facts: [['Started', at], ['Duration', took], ['Trigger', trig], ['Workflow ID', job + '-' + id]],
          link: ['RunDetail', 'Open run'], primary: k === 'fail' ? 'Re-run from failed step' : k === 'run' ? 'Cancel run' : null,
          reason: k === 'ok' ? null : 'Why', ext: ['Open in Temporal UI', '/workflows/' + job + '-' + id] } }));
      card = { kind: 'rows', title: 'Runs', note: 'Newest problems first', rows, total: 3412, pagerNote: 'last 24 hours',
        tools: { search: 'Search by job, asset or run ID', filters: [['Status', 'All'], ['Job', 'All'], ['Started', 'Last 24 hours']],
          bulk: { label: 'Bulk action', p: { title: ba[0], sub: 'Temporal batch operation on ' + n + ' runs', tone: this.state.ba === 'stop' ? 'warn' : 'info',
            note: ba[1] + ' You see the ' + n + ' runs before anything changes.',
            segs: [{ legend: 'Runs', key: 'br', opts: [['fail', 'Failed, 24 hours'], ['bf', 'Backfill bf-1042, running']] },
              { legend: 'Action', key: 'ba', opts: [['reset', 'Re-run'], ['cancel', 'Cancel'], ['stop', 'Terminate']] }],
            codeLabel: 'Runs it applies to (Temporal list filter)', code: query, reason: 'Why', primary: ba[0] + ' (' + n + ')', danger: this.state.ba === 'stop' } } } };
    } else {
      const rows = B.map(([id, asset, k, status, done, total, at, conc, by]) => ({
        name: asset, meta: id + ' · ' + done + ' of ' + total + ' partitions · started ' + at + ' by ' + by, k, status, bw: Math.round((done / total) * 100), bc: k === 'run' ? '#1F63E8' : k === 'ok' ? '#12A150' : 'var(--neutral-400, #9AA6BC)',
        p: { title: 'Backfill ' + id, sub: asset, k, status, tone: k === 'run' ? 'info' : 'ok',
          note: k === 'run' ? '4 partitions are running and 2 failed. Failed partitions retry at the end.' : '',
          facts: [['Done', done + ' of ' + total], ['Runs at once', conc], ['Started', at], ['Started by', by]],
          link: id === 'bf-1042' ? ['AssetDetail', 'Open asset'] : null, primary: k === 'run' ? 'Cancel backfill' : null } }));
      card = { kind: 'rows', title: 'Backfills', note: 'Each partition is its own child run', rows, total: 38, pagerNote: 'last 90 days',
        tools: { search: 'Search by asset or backfill ID', filters: [['Status', 'All']] } };
    }
    return {
      title: 'Runs', sub: 'Every run is a Temporal workflow. Filter, open one, or act on many at once with a batch operation.',
      action: { label: 'New backfill', p: { title: 'New backfill', sub: 'Rebuild past partitions of one asset',
        segs: [
          { legend: 'Asset', key: 'na', opts: [['c360', 'CUSTOMER_360'], ['rev', 'ARR_DAILY'], ['other', 'Search…']] },
          { legend: 'Partitions', key: 'nr', opts: [['missing', 'Only missing'], ['30', 'Last 30 days'], ['90', 'Last 90 days']] },
          { legend: 'Runs at once', key: 'nc', opts: [['2', '2'], ['4', '4'], ['8', '8']] },
        ], note: 'Each partition runs as a child workflow with retries. Cancel any time; finished partitions stay built.', primary: 'Start backfill' } },
      tiles: [['Runs, 24 hours', '3,412', '3,397 succeeded', 'ok'], ['Failed', '7', 'latest at 10:18', 'fail'], ['Running now', '18', '4 from backfill bf-1042', 'run']],
      seg: { key: 'f', opts: [['runs', 'Runs'], ['bf', 'Backfills 1 running']] },
      card,
    };
  }
}
Runs.nav = 'runs';
Runs.hero = 'runs';
