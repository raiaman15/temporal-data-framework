class Alerts extends Base {
  init() {
    return { f: 'sent' };
  }
  data() {
    const f = this.state.f;
    const R = [
      ['Run fails', 'Slack #data-alerts for jobs with Slack on (121), PagerDuty data-oncall for jobs with PagerDuty on (14)', 'Run fails after its last retry', 'Set per job on Jobs'],
      ['Blocking check fails', 'Jira project DATA, one ticket per check, closed when it passes', 'A blocking check fails', 'All data jobs'],
      ['Data is late', 'Slack #data-alerts when a freshness check is at risk, PagerDuty when it fails', 'Freshness check at risk or failed', 'Assets with a freshness check (16)'],
      ['Run recovers', 'Same place as the failure; resolves the PagerDuty incident and the Slack thread', 'Run succeeds after a failure', 'Any job that alerted'],
    ];
    const A = [
      ['ingest_cxsmapi failed', 'Check arr_non_negative · Slack, PagerDuty, Jira DATA-412 · 10:19', 'fail', 'Open', [['Slack #data-alerts', '10:19', 'ok'], ['PagerDuty paged data-oncall', '10:19', 'ok'], ['Jira DATA-412 opened', '10:19', 'ok'], ['Acknowledged', 'Waiting', 'idle']]],
      ['SEMANTIC.PRODUCT.USAGE_DAILY late', 'Freshness check failed · Slack and PagerDuty · 08:01', 'warn', 'Acknowledged', [['Slack warning', 'At risk at 07:20', 'ok'], ['PagerDuty paged', 'Failed at 08:01', 'ok'], ['Acknowledged by on-call', '08:09', 'ok']]],
      ['ingest_intercom retrying', 'Slack · 3 alerts grouped into 1 · 09:41', 'run', 'Grouped', [['First alert sent', '09:12', 'ok'], ['2 more grouped', 'Within 30 minutes', 'idle']]],
      ['check_worker_health recovered', 'Slack · PagerDuty incident resolved · 05:47', 'ok', 'Resolved', [['Failure paged', '05:31', 'ok'], ['Recovered, incident resolved', '05:47', 'ok']]],
    ];
    let card;
    if (f === 'sent') {
      const rows = A.map(([name, meta, k, status, steps]) => ({ name, meta, k, status,
        p: { title: name, sub: 'Alert', k, status, tone: k === 'fail' ? 'fail' : k === 'warn' ? 'warn' : 'info', steps, primary: k === 'fail' ? 'Acknowledge' : '',
          link: ['Runs', 'Open runs'] } }));
      card = { kind: 'rows', title: 'Alerts sent', note: 'Open first', rows, total: 184, pagerNote: 'last 30 days',
        tools: { search: 'Search by job, asset or ticket', filters: [['Status', 'All'], ['Channel', 'All'], ['Sent', 'Last 7 days']] } };
    } else {
      const rows = R.map(([name, meta, when, jobs], i) => ({ name, meta, k: 'ok', status: 'On',
        p: { title: name, sub: 'Alert rule', k: 'ok', status: 'On', tone: 'info', note: 'A notification step on the worker sends alerts. Tokens come from 1Password and never enter workflow history.',
          facts: [['When', when], ['Which jobs', jobs], ['Repeats', 'One alert per job per 30 minutes']],
          primary: 'Send test alert', link: i === 0 ? ['Jobs', 'Switch Slack and PagerDuty per job'] : ['Settings', 'Alert channels in Settings'] } }));
      card = { kind: 'rows', title: 'Rules', note: '4 rules cover every job', rows };
    }
    return {
      title: 'Alerts', sub: 'What was sent and why. Switch Slack and PagerDuty per job on Jobs; channels live in Settings.',
      tiles: [['Alerts, 7 days', '41', '6 paged on-call', 'idle'], ['Open now', '2', 'ingest_cxsmapi first', 'fail'], ['Jobs with PagerDuty', '14 of 132', 'tier 1 jobs', 'idle']],
      seg: { key: 'f', opts: [['sent', 'Sent'], ['rules', 'Rules 4']] },
      card,
    };
  }
}
Alerts.nav = 'alerts';
Alerts.hero = 'alerts';
