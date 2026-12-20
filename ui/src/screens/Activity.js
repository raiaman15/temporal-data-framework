class Activity extends Base {
  init() {
    return { f: 'all' };
  }
  data() {

    const f = this.state.f;
    // Standard log line used by every component: <UTC time> <LEVEL> <component>.<action> key=value ...
    const L = [
      ['2026-12-17T05:50:04Z', 'INFO', 'runs.rerun', 'actor=aman count=3 from=failed_step reason="Snowflake down 04:30-04:45Z" status=running done=1/3 batch=bulk-2026-12-17-0550'],
      ['2026-12-17T05:25:41Z', 'WARN', 'jobs.schedule.pause', 'actor=aman job=ingest_clari reason="Clari API outage"'],
      ['2026-12-17T05:10:12Z', 'INFO', 'workers.deployment.ramp', 'actor=neha version=v43 percent=10 reason="dbt 1.10 upgrade"'],
      ['2026-12-17T04:58:30Z', 'INFO', 'jobs.alerts.update', 'actor=aman job=ingest_cxsmapi pagerduty=on slack=on'],
      ['2026-12-17T04:20:03Z', 'ERROR', 'checks.fail', 'actor=system check=arr_non_negative asset=CLEAN.CXSMAPI.SUBSCRIPTIONS blocking=true run=e21b74d0'],
      ['2026-12-17T03:42:19Z', 'INFO', 'runs.cancel', 'actor=aman asset=SEMANTIC.REVENUE.PIPELINE_FORECAST count=4 reason="late web sessions data" status=done'],
      ['2026-12-17T01:06:55Z', 'WARN', 'governance.retention.hold', 'actor=priya table=RAW.INTERCOM.CONVERSATIONS until=2027-06-30 reason="legal hold"'],
      ['2026-12-16T13:10:27Z', 'INFO', 'utilities.credential.rotate', 'actor=aman credential=sf_svc_ingest type=keypair stores=1password,aws_dev,aws_prod test=passed'],
      ['2026-12-16T10:35:48Z', 'ERROR', 'runs.terminate', 'actor=neha run=9b1e44c2 asset=RAW.SALESFORCE.ACCOUNT reason="stuck on a locked table"'],
      ['2026-12-16T09:02:11Z', 'INFO', 'settings.alert_channel.update', 'actor=aman channel=slack target=#data-platform'],
    ];
    const rows = L.map(([ts, lvl, ev, kv]) => {
      const facts = [['Time (UTC)', ts], ['Level', lvl], ['Event', ev]].concat(kv.match(/(\w+)=("[^"]*"|\S+)/g).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1).replace(/"/g, '')]; }));
      const k = lvl === 'ERROR' ? 'fail' : lvl === 'WARN' ? 'warn' : 'ok';
      return { name: ev, ts: ts.replace('T', ' '), lvl, line: ev + '  ' + kv, k, status: lvl,
        p: { title: ev, sub: ts.replace('T', ' ') + ' UTC', k, status: lvl, facts, codeLabel: 'Log line', code: ts + ' ' + lvl + ' ' + ev + ' ' + kv,
          note: 'Same format everywhere: UTC time, level, component.action, then key=value pairs. Also sent to OpenTelemetry logs.' } };
    });
    return {
      title: 'Activity', sub: 'One log for every action in the app, one line per event, times in UTC. Each action also carries your name and reason into Temporal.',
      tiles: [['Events today', '9', 'by 2 people and the system', 'idle'], ['Errors today', '1', 'checks.fail', 'fail'], ['Warnings today', '2', 'pause, retention hold', 'warn']],
      card: { kind: 'log', title: 'Activity log', note: 'Click a line for its fields', rows, total: 1284, pagerNote: 'last 30 days', logHead: 'TIME (UTC)           LEVEL   EVENT  key=value ...',
        tools: { search: 'Filter, e.g. component=jobs actor=aman', filters: [['Level', 'All'], ['Component', 'All'], ['Actor', 'All'], ['When', 'Last 30 days']] } },
    };
  }
}
Activity.nav = 'activity';
Activity.hero = 'activity';
