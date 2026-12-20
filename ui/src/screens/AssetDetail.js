class AssetDetail extends Base {
  init() {
    return { view: 'lin', mp: 'latest' };
  }
  data() {

    const v = this.state.view;
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const start = Date.UTC(2026, 8, 18);
    const dateOf = (i) => { const d = new Date(start + i * 86400000); return d.getUTCDate() + ' ' + M[d.getUTCMonth()]; };
    const kind = (i) => (i === 41 || i === 63 ? 'fail' : i >= 31 && i <= 34 ? 'run' : i >= 35 && i <= 83 ? 'idle' : 'ok');
    const INFO = { ok: ['Built', 'after a parent updated'], run: ['Running', 'in backfill bf-1042'], fail: ['Failed', 'Snowflake query timed out after 3 retries'], idle: ['Missing', 'queued in backfill bf-1042'] };
        const checks = [
      { name: 'unique_customer_id', meta: 'Blocking · 0 duplicates in 1.84M rows', k: 'ok', status: 'Passed',
        p: { title: 'unique_customer_id', sub: 'Blocking check on CUSTOMER_360', k: 'ok', status: 'Passed', facts: [['Last run', '11:09'], ['Result', '0 duplicates']],
          codeLabel: 'SQL it runs', code: 'select customer_id, count(*)\nfrom SEMANTIC.CUSTOMER.CUSTOMER_360\ngroup by 1\nhaving count(*) > 1', primary: 'Run check' } },
      { name: 'not_null_customer_id', meta: 'Blocking · 0 nulls', k: 'ok', status: 'Passed',
        p: { title: 'not_null_customer_id', sub: 'Blocking check on CUSTOMER_360', k: 'ok', status: 'Passed', facts: [['Last run', '11:09'], ['Result', '0 nulls']],
          codeLabel: 'SQL it runs', code: 'select count(*)\nfrom SEMANTIC.CUSTOMER.CUSTOMER_360\nwhere customer_id is null', primary: 'Run check' } },
      { name: 'fresh_by_0700', meta: 'Freshness · ready by 07:00 every day · met today at 06:58', k: 'ok', status: 'Met',
        p: { title: 'fresh_by_0700', sub: 'Freshness check on CUSTOMER_360', k: 'ok', status: 'Met', note: 'Warns in Slack when predicted late, pages on-call when missed.',
          facts: [['Ready by', '07:00 Asia/Kolkata'], ['Today', 'Met at 06:58'], ['Last 30 days', 'Met 29 of 30']], primary: 'Run check' } },
    ];
    let card;
    const COLS = [
      ['CUSTOMER_ID', 'number · unique, not null', 'ok', 'Key', 'CLEAN.SALESFORCE.ACCOUNT.ACCOUNT_ID, CLEAN.CXSMAPI.SUBSCRIPTIONS.ACCOUNT_ID', 'customer'],
      ['ACCOUNT_NAME', 'text', 'idle', 'No tags', 'CLEAN.SALESFORCE.ACCOUNT.NAME', 'customer'],
      ['ARR_USD', 'number(18,2)', 'warn', 'Parent check failed', 'CLEAN.CXSMAPI.SUBSCRIPTIONS.ARR_USD', 'revenue'],
      ['PRIMARY_EMAIL', 'text · personal data', 'ok', 'Masked', 'CLEAN.INTERCOM.CONTACTS.EMAIL', 'pii:email'],
      ['FULL_NAME', 'text · personal data', 'ok', 'Masked', 'CLEAN.SALESFORCE.USER.NAME', 'pii:name'],
      ['APPLICATIONS', 'number', 'idle', 'No tags', 'CLEAN.CLOUD_API.APPLICATIONS (count)', 'product'],
    ];
    if (v === 'cols') card = { kind: 'rows', title: 'Columns', note: 'Tags, personal data and where each column comes from', total: 24,
      tools: { search: 'Search 24 columns' },
      rows: COLS.map(([name, meta, k, status, from, tag]) => ({ name, meta: meta + ' · from ' + from.split(',')[0].split('.').slice(1).join('.'), k, status,
        p: { title: name, sub: 'Column of SEMANTIC.CUSTOMER.CUSTOMER_360', k, status, tone: k === 'warn' ? 'warn' : 'info',
          note: status === 'Masked' ? 'Snowflake masking policy. Roles with PII_READER see the value; everyone else sees a mask.' : '',
          facts: [['Type', meta.split(' ·')[0]], ['Tag', tag], ['Comes from', from], ['Lineage', 'OpenLineage, synced to OpenMetadata']],
          link: status === 'Masked' ? ['Governance', 'Personal data rules'] : null } })) };
    else if (v === 'parts') card = { kind: 'grid', title: 'Daily partitions, 18 Sep to 16 Dec', note: '37 built, 4 running, 2 failed, 47 missing', grid: { n: 90, def: 41, kind,
      legend: [['Built', 'ok'], ['Running', 'run'], ['Failed', 'fail'], ['Missing', 'idle']],
      read: (i) => [dateOf(i), INFO[kind(i)][0] + ', ' + INFO[kind(i)][1], kind(i)] } };
    else if (v === 'lin') {
      const P = [['Salesforce', 'SALESFORCE', 'ACCOUNT', 'ok', true], ['CXSMAPI (internal)', 'CXSMAPI', 'SUBSCRIPTIONS', 'fail', true], ['Cloud API (internal)', 'CLOUD_API', 'ORGANIZATIONS', 'ok', true], ['Intercom', 'INTERCOM', 'CONTACTS', 'run', true]];
      const nodes = [], edges = [];
      P.forEach(([src, sc, t, k, auto], i) => {
        const a = this.isOn('dbt_ingest_' + sc.toLowerCase(), auto);
        nodes.push({ id: 's' + i, label: src, sub: 'ingest_' + sc.toLowerCase(), col: 0, row: i, k, link: ['Jobs', 'Open ingest_' + sc.toLowerCase()] });
        nodes.push({ id: 'r' + i, label: 'RAW.' + sc + '.' + t, sub: 'as loaded', col: 1, row: i, k: k === 'fail' ? 'ok' : k });
        nodes.push({ id: 'c' + i, label: 'CLEAN.' + sc + '.' + t, sub: k === 'fail' ? 'check failed' : 'same columns, typed', col: 2, row: i, k: k === 'run' ? 'idle' : k });
        edges.push(['s' + i, 'r' + i, false], ['r' + i, 'c' + i, !a], ['c' + i, 'm', false]);
      });
      nodes.push({ id: 'm', label: 'CUSTOMER.CUSTOMER_360', sub: 'joins 4 CLEAN tables', col: 3, row: 1.5, k: 'run' });
      card = { kind: 'flow', title: 'Lineage', note: 'Table level, 2 hops up', flow: { cols: ['Source', 'RAW', 'CLEAN', 'SEMANTIC'], rows: 4, nodes, edges, def: 'm' } };
    }
    else card = { kind: 'rows', title: 'Checks', note: '2 blocking, 1 freshness', rows: checks };
    return {
      crumb: ['Assets', 'Assets'], title: 'SEMANTIC.CUSTOMER.CUSTOMER_360', sub: 'Joins Salesforce accounts, CXSMAPI subscriptions, Cloud API organizations and Intercom contacts. Daily partitions, built by dbt when a CLEAN parent changes.',
      action: { label: 'Materialize', p: { title: 'Materialize CUSTOMER_360', sub: 'Starts a run on the dbt task queue',
        segs: [{ legend: 'Partitions', key: 'mp', opts: [['latest', '16 Dec'], ['missing', 'Missing 47'], ['week', 'Last 7 days']] }],
        tone: 'warn', note: 'All parents are up to date except CLEAN.CXSMAPI.SUBSCRIPTIONS, which has a failing check.', primary: 'Start run' } },
      tiles: [['Last built', '11:09', 'took 3m 12s, usually 3m', 'ok'], ['Rows', '1.84M', 'in the latest partition', 'idle'], ['Checks', '3 of 3', 'passing, incl. freshness', 'ok']],
      seg: { key: 'view', opts: [['lin', 'Lineage'], ['cols', 'Columns 24'], ['parts', 'Partitions'], ['checks', 'Checks 3']] },
      card,
    };
  }
}
AssetDetail.nav = 'assets';
AssetDetail.hero = 'assets';
