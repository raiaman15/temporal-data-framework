class Settings extends Base {
  init() {
    return { view: 'conn' };
  }
  data() {

    const v = this.state.view;
    const conn = [
      { name: 'Temporal server', meta: 'temporal.internal:7233 · namespace data-prod · mTLS', k: 'ok', status: 'Connected',
        p: { title: 'Temporal server', sub: 'The app talks to Temporal through its API only', k: 'ok', status: 'Connected',
          facts: [['Address', 'temporal.internal:7233'], ['Namespace', 'data-prod'], ['Sign-in', 'mTLS, certificate from 1Password'], ['Server version', '1.32'], ['Keeps history for', '30 days'], ['Profile', 'prod in temporal.toml']],
          primary: 'Test connection' } },
      { name: 'Temporal UI', meta: 'localhost:8080 · used by every "Open in Temporal UI" link', k: 'ok', status: 'Linked',
        p: { title: 'Temporal UI', sub: 'The standard Temporal web UI', k: 'ok', status: 'Linked',
          note: 'Use it for full event history, stack traces and anything this app does not show. Links open the same run, schedule or queue there.',
          facts: [['Address', 'http://localhost:8080'], ['Namespace', 'data-prod']], ext: ['Open Temporal UI', ''] } },
      { name: 'State database', meta: 'Postgres · framework_state · read and write', k: 'ok', status: 'Connected',
        p: { title: 'State database', sub: 'Framework tables, read directly for fast pages', k: 'ok', status: 'Connected',
          note: 'Holds asset status, partitions, check results and the activity log. Workers write it through the framework. This app reads it directly and writes only the activity log.',
          facts: [['Host', 'state-db.internal:5432'], ['Database', 'framework_state'], ['User', 'app_local'], ['Password', 'From 1Password, never shown']], primary: 'Test connection' } },
      { name: 'Snowflake', meta: 'Databases RAW, CLEAN and SEMANTIC · key pair from 1Password', k: 'ok', status: 'Connected',
        p: { title: 'Snowflake', sub: 'Where every layer lives', k: 'ok', status: 'Connected',
          note: 'Jobs write RAW, dbt builds CLEAN and SEMANTIC. This app reads query history for cost per run and asset.',
          facts: [['Account', '[account]'], ['Databases', 'RAW, CLEAN, SEMANTIC'], ['Sign-in', 'Key pair, private key from 1Password'], ['Warehouse', 'UI_XS']], link: ['CredentialRotation', 'Rotate credentials'] } },
      { name: 'OpenMetadata', meta: 'Catalog · assets, columns, tags, owners and lineage pushed after each dbt build', k: 'ok', status: 'Synced 11:30',
        p: { title: 'OpenMetadata', sub: 'Catalog', k: 'ok', status: 'Synced 11:30', note: 'Lineage comes from OpenLineage events sent by every run.', facts: [['Tables', '1,322'], ['Columns', '18,940'], ['Token', 'From 1Password, rotated with Credential rotation']], primary: 'Sync now' } },
      { name: '1Password', meta: 'Desktop app · asks before each use', k: 'ok', status: 'Ready',
        p: { title: '1Password', sub: 'Credentials for this app and utilities', k: 'ok', status: 'Ready', facts: [['Vault', 'Data platform'], ['Asks', 'Before each use'], ['Items used', '5'], ['Stored by this app', 'Nothing']] } },
    ];
    const CH = [
      ['Slack', 'Bot in #data-alerts, #data-platform, #data-oncall', 'ok', 'Connected', 'Bot token in 1Password: Slack / alerts-bot'],
      ['PagerDuty', 'Events API v2 · service data-oncall', 'ok', 'Connected', 'Routing key in 1Password: PagerDuty / data-oncall'],
      ['Jira', 'Project DATA · issue type Bug · closes on pass', 'ok', 'Connected', 'API token in 1Password: Jira / data-bot'],
    ];
    const chans = CH.map(([name, meta, k, status, sec]) => ({ name, meta, k, status,
      p: { title: name, sub: 'Alert channel', k, status, tone: 'info', note: 'Read on the worker at send time, never stored in workflow history. ' + sec + '.',
        primary: 'Send test', link: ['Alerts', 'Alert rules'] } }));
    const M = this.model();
    const lay = M.layers.slice(1).map((l, i) => ({ name: l.label + ' layer', meta: 'Database ' + l.db + ' · ' + l.rule, k: 'ok', status: i === 0 ? M.S.length + ' schemas' : i === 1 ? 'Mirrors RAW' : M.sem.length + ' models',
      p: { title: l.label + ' layer', sub: 'Set in framework.toml under [layers.' + l.id.toLowerCase() + ']', k: 'ok', status: 'Configured',
        note: i === 0 ? 'Each ingestion job writes its source as is to RAW.<SOURCE>.<TABLE>. Nothing is renamed or filtered here.' : i === 1 ? 'dbt builds one CLEAN table for every RAW table, with the same schema and table name. Types, dedupe and masking happen here.' : 'Semantic models choose their own schema and join, filter and aggregate CLEAN tables.',
        facts: i === 0 ? [['Database', 'RAW'], ['Schema name', 'Source name, upper case'], ['Written by', 'Ingestion jobs (dlt)'], ['Next step', 'Auto dbt, per job']]
          : i === 1 ? [['Database', 'CLEAN'], ['Schema name', 'Same as RAW'], ['Table name', 'Same as RAW'], ['Built by', 'dbt, per source'], ['Missing CLEAN tables', 'None']]
          : [['Database', 'SEMANTIC'], ['Schema name', 'Free, by domain'], ['Built by', 'dbt_semantic'], ['Runs when', 'All CLEAN parents are fresh']],
        code: i === 0 ? '[layers.raw]\ndatabase = "RAW"\nschema = "{source}"\n\n[layers.clean]\ndatabase = "CLEAN"\nmirror = "raw"\n\n[layers.semantic]\ndatabase = "SEMANTIC"\nschema = "free"' : '', codeLabel: 'framework.toml', primary: 'Edit' } }));
    return {
      title: 'Settings', sub: 'What the app connects to, how the data layers are named, and where alerts can go. Secrets always come from 1Password.',
      tiles: [['Temporal', 'Connected', 'data-prod, server 1.32', 'ok'], ['Snowflake', 'Connected', 'RAW, CLEAN, SEMANTIC', 'ok'], ['Alert channels', '3', 'Slack, PagerDuty, Jira', 'ok']],
      seg: { key: 'view', opts: [['conn', 'Connections 6'], ['lay', 'Data layers 3'], ['ch', 'Alert channels 3']] },
      card: v === 'conn' ? { kind: 'rows', title: 'Connections', note: 'Secrets come from 1Password', rows: conn } : v === 'lay' ? { kind: 'rows', title: 'Data layers', note: 'RAW → CLEAN → SEMANTIC, all configurable', rows: lay } : { kind: 'rows', title: 'Alert channels', note: 'Used by the rules on Alerts', rows: chans },
    };
  }
}
Settings.nav = 'settings';
Settings.hero = 'schedules';
