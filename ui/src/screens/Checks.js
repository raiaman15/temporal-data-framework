class Checks extends Base {
  init() {
    return { f: 'look' };
  }
  data() {

    const C = [
      ['arr_non_negative', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'Blocking', 'fail', 'Failed', '12 rows below zero', '10:18', 'select count(*)\nfrom CLEAN.CXSMAPI.SUBSCRIPTIONS\nwhere amount < 0'],
      ['row_count_within_5pct', 'CLEAN.GAINSIGHT_PX.EVENTS', 'Warning', 'warn', 'Warning', 'Volume: row count down 31% on yesterday', '06:36', 'select count(*) from CLEAN.GAINSIGHT_PX.EVENTS\nwhere event_date = current_date - 1'],
      ['fresh_by_1200', 'SEMANTIC.REVENUE.ARR_DAILY', 'Warning', 'warn', 'At risk', 'Freshness: ready by 12:00 on business days, predicted 12:20 because a parent check failed', '11:25', '-- predicted from parent runs and the usual build time\nready_by: "12:00 Asia/Kolkata"\ncalendar: business_days_in'],
      ['fresher_than_3h', 'RAW.GAINSIGHT_PX.EVENTS', 'Warning', 'warn', 'Warning', 'Freshness: last data 06:31, past the 3-hour target', '11:25', 'select max(loaded_at)\nfrom RAW.GAINSIGHT_PX.EVENTS'],
      ['not_null_conversation_id', 'CLEAN.INTERCOM.CONVERSATIONS', 'Blocking', 'idle', 'Not run', 'Waiting for the source run to finish', '09:07', 'select count(*)\nfrom CLEAN.INTERCOM.CONVERSATIONS\nwhere conversation_id is null'],
      ['unique_customer_id', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'Blocking', 'ok', 'Passed', '0 duplicates in 1.84M rows', '11:09', 'select customer_id, count(*)\nfrom SEMANTIC.CUSTOMER.CUSTOMER_360\ngroup by 1 having count(*) > 1'],
      ['arr_matches_cxsmapi', 'SEMANTIC.REVENUE.ARR_DAILY', 'Blocking', 'ok', 'Passed', 'Difference 0.00% on 15 Dec', '06:12', 'select abs(r.total - b.total) / b.total\nfrom SEMANTIC.REVENUE.ARR_DAILY r\njoin billing_totals b using (day)'],
      ['not_null_customer_id', 'SEMANTIC.CUSTOMER.CUSTOMER_360', 'Blocking', 'ok', 'Passed', '0 nulls', '11:09', 'select count(*)\nfrom SEMANTIC.CUSTOMER.CUSTOMER_360\nwhere customer_id is null'],
      ['unique_subscription_id', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'Blocking', 'ok', 'Passed', '0 duplicates', '10:18', 'select subscription_id, count(*)\nfrom CLEAN.CXSMAPI.SUBSCRIPTIONS\ngroup by 1 having count(*) > 1'],
      ['currency_in_allowed_list', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'Warning', 'ok', 'Passed', 'All 14 currencies allowed', '10:18', "select distinct currency\nfrom CLEAN.CXSMAPI.SUBSCRIPTIONS\nwhere currency not in (select code from currencies)"],
      ['accepted_event_types', 'CLEAN.CLOUD_API.APPLICATIONS', 'Blocking', 'ok', 'Passed', 'All values accepted', '11:26', 'select distinct event_type\nfrom CLEAN.CLOUD_API.APPLICATIONS'],
      ['unique_forecast_id', 'CLEAN.CLARI.FORECAST', 'Blocking', 'ok', 'Passed', '0 duplicates', '08:20', 'select forecast_id, count(*)\nfrom CLEAN.CLARI.FORECAST\ngroup by 1 having count(*) > 1'],
      ['row_count_anomaly', 'RAW.CLOUD_API.APPLICATIONS', 'Warning', 'ok', 'Passed', 'Volume: 2.1M rows, inside the 14-day band', '11:26', 'compare today\'s row count with a 14-day band'],
    ];
    const K = [
      ['gainsight_px_events v1', 'CLEAN.GAINSIGHT_PX.EVENTS', 'warn', 'At risk', 'Column referrer was dropped upstream; the contract needs it', 3, 'Not enforced until the change is decided'],
      ['cxsmapi_subscriptions v3', 'CLEAN.CXSMAPI.SUBSCRIPTIONS', 'ok', 'Kept', '14 columns: names, types, not-null and unique keys', 4, 'Enforced on every build'],
      ['intercom_conversations v2', 'CLEAN.INTERCOM.CONVERSATIONS', 'ok', 'Kept', '11 columns, conversation_id unique', 2, 'Enforced on every build'],
      ['salesforce_account v4', 'CLEAN.SALESFORCE.ACCOUNT', 'ok', 'Kept', '18 columns, email marked personal', 5, 'Enforced on every build'],
      ['product_events v2', 'CLEAN.CLOUD_API.APPLICATIONS', 'ok', 'Kept', '9 columns, event_type from an allowed list', 2, 'Enforced on every build'],
    ];
    const S = [
      ['RAW.GAINSIGHT_PX.EVENTS: referrer dropped', 'Breaking. Breaks contract gainsight_px_events v1 · seen 06:31', 'fail', 'Held', 'columns:\n- referrer  varchar   removed\nused by: CLEAN.GAINSIGHT_PX.EVENTS.referrer_domain'],
      ['RAW.SALESFORCE.ACCOUNT: segment added', 'Additive, safe · loaded as a new column · 11:04', 'ok', 'Accepted', 'columns:\n+ segment  varchar   added'],
      ['RAW.CXSMAPI.SUBSCRIPTIONS: amount widened', 'number(12,2) to number(18,4) · safe · 15 Dec', 'ok', 'Accepted', 'columns:\n~ amount  number(12,2) -> number(18,4)'],
    ];
    const f = this.state.f;
    let rows, card;
    const typ = (n) => /fresh/.test(n) ? 'Freshness' : /row_count/.test(n) ? 'Volume' : 'Test';
    const all = C.map((c) => [...c, typ(c[0])]).concat(K.map(([name, asset, k, status, what]) => [name, asset, k === 'warn' ? 'Warning' : 'Blocking', k, status, what, 'Every build', 'contract: ' + name.replace(' ', '\nversion: ') + '\ncolumns:\n  - name: id\n    type: varchar\n    tests: [not_null, unique]', 'Contract']));
    if (f !== 'sch') {
      const pick = f === 'look' ? all.filter((c) => c[3] === 'fail' || c[3] === 'warn') : all;
      const ord = ['fail', 'warn', 'idle', 'ok'];
      rows = pick.sort((a, b) => ord.indexOf(a[3]) - ord.indexOf(b[3])).map(([name, asset, sev, k, status, result, at, sql, type]) => ({
        name, meta: type + ' · ' + asset + ' · ' + sev.toLowerCase() + ' · ' + at, k, status,
        p: { title: name, sub: type + ' check on ' + asset, k, status, tone: k === 'fail' ? 'fail' : k === 'warn' ? 'warn' : 'info', note: result,
          facts: [['Asset', asset], ['Type', type], ['If it fails', sev === 'Blocking' ? 'Holds back the assets below it' : 'Warns only'], ['Last run', at]],
          codeLabel: type === 'Contract' ? 'Contract (YAML in the job repo)' : type === 'Freshness' ? 'Freshness rule' : 'SQL it runs', code: sql, primary: 'Run check', link: ['AssetDetail', 'Open asset'] } }));
      card = { title: f === 'look' ? 'Checks that need a look' : 'All checks', note: 'Tests, freshness, volume and contracts', total: f === 'look' ? rows.length : 2140,
        tools: { search: 'Search 2,140 checks by name or asset', filters: [['Type', 'All'], ['If it fails', 'All'], ['Layer', 'All']] } };
    } else {
      rows = S.map(([name, meta, k, status, diff]) => ({
        name, meta, k, status,
        p: { title: name, sub: 'Detected by comparing columns with the last run', k, status, tone: k === 'fail' ? 'fail' : 'info',
          note: k === 'fail' ? 'Loading continues into RAW, but CLEAN.GAINSIGHT_PX.EVENTS is held back until someone accepts or rejects the change.' : 'Safe changes are accepted on their own and logged.',
          codeLabel: 'What changed', code: diff, reason: k === 'fail' ? 'Why accept this change?' : '', danger: false,
          primary: k === 'fail' ? 'Accept and update contract' : '', link: ['Assets', 'See downstream assets'] } }));
      card = { title: 'Schema changes', note: 'Last 30 days', total: 27, tools: { search: 'Search by table', filters: [['Kind', 'All']] } };
    }
    return {
      title: 'Quality', sub: 'Every check in one list: tests, freshness (ready by a time), volume and data contracts. A failing blocking check or a breaking schema change holds back the assets below it.',
      tiles: [['Checks passing', '2,134 of 2,140', '1 failed, 4 warnings, 1 not run', 'ok'], ['Freshness checks at risk', '1 of 16', 'ARR_DAILY, ready by 12:00', 'warn'], ['Held schema changes', '1', 'RAW.GAINSIGHT_PX.EVENTS', 'fail']],
      seg: { key: 'f', opts: [['look', 'Need a look 5'], ['all', 'All checks'], ['sch', 'Schema changes 1 held']] },
      card: { kind: 'rows', ...card, rows },
    };
  }
}
Checks.nav = 'checks';
Checks.hero = 'quality';
