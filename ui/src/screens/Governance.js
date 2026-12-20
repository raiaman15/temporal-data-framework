class Governance extends Base {
  init() {
    return { f: 'ret', pc: 'email', pt: 'mask', rs: 'table', rk: '13m' };
  }
  data() {

    const f = this.state.f;
    const R = [
      ['RAW.CLOUD_API.APPLICATIONS', 'Keep 13 months by loaded_at · dry run: 4.2M rows would go', 'warn', 'Needs approval', '13 months', 'loaded_at', '4,212,880', "delete from RAW.CLOUD_API.APPLICATIONS\nwhere loaded_at < dateadd(month, -13, current_date)"],
      ['RAW.GAINSIGHT_PX.EVENTS', 'Keep 400 days by event_date · 1.1M rows removed 1 Dec', 'ok', 'Applied', '400 days', 'event_date', '0', "delete from RAW.GAINSIGHT_PX.EVENTS\nwhere event_date < dateadd(day, -400, current_date)"],
      ['RAW.INTERCOM.CONVERSATIONS', 'Keep 7 years · legal hold until 30 Jun 2027', 'idle', 'On hold', '7 years', 'created_at', '0 (on hold)', '-- legal hold: nothing is deleted'],
      ['RAW.CXSMAPI.SUBSCRIPTIONS', 'Keep 7 years by start_date', 'ok', 'Applied', '7 years', 'start_date', '0', "delete from RAW.CXSMAPI.SUBSCRIPTIONS\nwhere start_date < dateadd(year, -7, current_date)"],
      ['RAW.SALESFORCE.ACCOUNT', 'Keep 2 years after an account closes', 'ok', 'Applied', '2 years after close', 'closed_at', '212', "delete from RAW.SALESFORCE.ACCOUNT\nwhere closed_at < dateadd(year, -2, current_date)"],
      ['RAW.TOGGL.TIME_ENTRIES', 'Keep 3 years · runs daily', 'ok', 'Applied', '3 years', 'started_at', '38', "delete from RAW.TOGGL.TIME_ENTRIES\nwhere started_at < dateadd(year, -3, current_date)"],
    ];
    const P = [
      ['CLEAN.INTERCOM.CONVERSATIONS.BODY', 'Free text · phone numbers in 3% of rows · found by pattern', 'warn', 'Needs review', 'Free text', 'Not masked yet'],
      ['CLEAN.GAINSIGHT_PX.EVENTS.USER_AGENT', 'Possible device ID · 61% sure · found by model', 'warn', 'Needs review', 'Device ID', 'Not masked yet'],
      ['CLEAN.SALESFORCE.USER.EMAIL', 'Email · 99% sure · from dbt meta and pattern', 'ok', 'Masked', 'Email', 'Masking policy PII_EMAIL'],
      ['RAW.GAINSIGHT_PX.EVENTS.IP_ADDRESS', 'IP address · hashed in CLEAN', 'ok', 'Hashed', 'IP address', 'SHA-256 with salt in CLEAN.GAINSIGHT_PX.EVENTS'],
      ['CLEAN.INTERCOM.CONTACTS.PHONE', 'Phone · 98% sure', 'ok', 'Masked', 'Phone', 'Masking policy PII_PHONE'],
      ['SEMANTIC.CUSTOMER.CUSTOMER_360.FULL_NAME', 'Name · from dbt meta', 'ok', 'Masked', 'Name', 'Masking policy PII_NAME'],
    ];
    let card;
    if (f === 'ret') {
      card = { kind: 'rows', title: 'Retention policies', note: 'Applied monthly, dry run first', total: 64, tools: { search: 'Search by table or schema', filters: [['Status', 'All'], ['Layer', 'All']] }, rows: R.map(([name, meta, k, status, keep, col, n, sql]) => ({ name, meta, k, status,
        p: { title: name, sub: 'Retention policy', k, status, tone: k === 'warn' ? 'warn' : 'info',
          note: k === 'warn' ? 'The dry run found more than 1M rows to delete, so applying needs a second person to approve. Nothing has been deleted.' : 'Applied by the apply_retention job on the 1st of each month.',
          facts: [['Keep', keep], ['Date column', col], ['Rows that would go now', n], ['Schedule', name === 'RAW.TOGGL.TIME_ENTRIES' ? 'Daily' : 'Monthly, 1st at 03:00'], ['Last dry run', '16 Dec 03:00'], ['Approval', 'Needed over 1M rows']],
          codeLabel: 'What it runs', code: sql, toggles: [{ key: 'dr_' + name, def: true, label: 'Dry run only', on: 'Counts rows and shows the oldest kept. Deletes nothing.', off: 'Deletes the rows. Snowflake Time Travel keeps them 7 more days.' }],
          reason: k === 'warn' ? 'Why approve this delete?' : '', danger: k === 'warn', primary: k === 'warn' ? 'Approve and apply' : 'Run dry run' } })) };
    } else if (f === 'pii') {
      card = { kind: 'rows', title: 'Personal data columns', note: 'Needs review first · scanned after each schema change', total: 318, tools: { search: 'Search by column or table', filters: [['Status', 'All'], ['Class', 'All'], ['Layer', 'All']] }, rows: P.map(([name, meta, k, status, cls, how]) => ({ name, meta, k, status,
        p: { title: name, sub: 'Column', k, status, tone: k === 'warn' ? 'warn' : 'info', note: 'Masking is a Snowflake masking policy. Roles with PII_READER see the raw value; everyone else sees a mask. Tags sync to OpenMetadata.',
          facts: [['Found as', cls], ['Treatment now', how], ['Seen in', '3 downstream models'], ['Last scan', '16 Dec 06:40']],
          segs: [{ legend: 'Class', key: 'pc', opts: [['email', 'Email'], ['phone', 'Phone'], ['free', 'Free text'], ['none', 'Not personal']] },
            { legend: 'Treatment', key: 'pt', opts: [['mask', 'Mask'], ['hash', 'Hash'], ['drop', 'Drop'], ['keep', 'Leave']] }],
          reason: 'Why this treatment?', primary: 'Save' } })) };
    }
    return {
      title: 'Governance', sub: 'Retention and personal data rules, applied by the framework to every table and synced to OpenMetadata. Tags and column lineage are on each asset.',
      action: { label: 'New retention policy', p: { title: 'New retention policy', sub: 'Starts with a dry run',
        segs: [{ legend: 'Applies to', key: 'rs', opts: [['table', 'One table'], ['schema', 'Schema'], ['db', 'Database']] }, { legend: 'Keep', key: 'rk', opts: [['90d', '90 days'], ['13m', '13 months'], ['2y', '2 years'], ['7y', '7 years']] }],
        toggles: [{ key: 'nrdry', def: true, label: 'Dry run first', on: 'The first run only counts rows. You apply it after checking.', off: 'Deletes on the first run.' }],
        reason: 'Why this policy?', primary: 'Save and dry run' } },
      tiles: [['Retention policies', '64', '1 needs approval', 'warn'], ['Personal data columns', '318', '2 need review', 'warn'], ['Tables with an owner', '1,316 of 1,322', 'synced to OpenMetadata 11:30', 'ok']],
      seg: { key: 'f', opts: [['ret', 'Retention'], ['pii', 'Personal data 2 to review']] },
      card,
    };
  }
}
Governance.nav = 'governance';
Governance.hero = 'governance';
