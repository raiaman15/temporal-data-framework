class Assets extends Base {
  init() {
    return { view: 'all' };
  }
  data() {
    const asset = (name, sub, meta, k, status, lead, facts, note) => ({ name, meta, k, status, lead,
      p: { title: name, sub, k, status, tone: k === 'fail' ? 'fail' : k === 'warn' ? 'warn' : 'info', note, facts, primary: 'Materialize', link: ['AssetDetail', 'Open asset, lineage and columns'] } });
    const look = [
      asset('CLEAN.CXSMAPI.SUBSCRIPTIONS', 'CLEAN table, built by dbt', 'CLEAN · ingest_cxsmapi · updated 10:18 · tier 1, revenue', 'fail', 'Check failed', '412K rows',
        [['Built by', 'dbt, after ingest_cxsmapi'], ['Updated', '10:18'], ['Checks', '2 of 3 passing'], ['Holds back', 'SEMANTIC.REVENUE.ARR_DAILY']], 'arr_non_negative found 12 rows below zero.'),
      asset('SEMANTIC.REVENUE.ARR_DAILY', 'SEMANTIC model, daily partitions', 'SEMANTIC · dbt_semantic · updated 06:12 · tier 1, revenue', 'warn', 'Held back', '96K rows',
        [['Built by', 'dbt_semantic'], ['Updated', '06:12'], ['Waiting on', 'CLEAN.CXSMAPI.SUBSCRIPTIONS']], 'Held back by the failing check on CLEAN.CXSMAPI.SUBSCRIPTIONS.'),
      asset('RAW.GAINSIGHT_PX.EVENTS', 'RAW table, loaded as is', 'RAW · ingest_gainsight_px · last file 06:31 · product', 'warn', 'Late', '88M rows',
        [['Loaded by', 'ingest_gainsight_px'], ['Updated', '06:31'], ['Freshness check', 'Within 3 hours']], 'No new files since 06:31.'),
      asset('SEMANTIC.PRODUCT.USAGE_DAILY', 'SEMANTIC model, daily partitions', 'SEMANTIC · dbt_semantic · updated 06:40 · product', 'warn', 'Late', '1.2M rows',
        [['Built by', 'dbt_semantic'], ['Updated', '06:40'], ['Waiting on', 'CLEAN.GAINSIGHT_PX.EVENTS']], 'Late because Gainsight PX files are late.'),
    ];
    const ok = [
      asset('SEMANTIC.CUSTOMER.CUSTOMER_360', 'SEMANTIC model, daily partitions', 'SEMANTIC · dbt_semantic · building since 11:09 · tier 1, customer', 'run', 'Building', '1.84M rows',
        [['Built by', 'dbt_semantic'], ['Parents', '4 CLEAN tables'], ['Checks', '2 of 2 passing']], 'Rebuilding after CLEAN.SALESFORCE.ACCOUNT changed.'),
      asset('RAW.SALESFORCE.ACCOUNT', 'RAW table, loaded as is', 'RAW · ingest_salesforce · updated 11:00 · tier 1, sales', 'ok', 'Up to date', '2.3M rows',
        [['Loaded by', 'ingest_salesforce'], ['Updated', '11:00'], ['Freshness check', 'Within 2 hours']], ''),
      asset('CLEAN.SALESFORCE.ACCOUNT', 'CLEAN table, built by dbt', 'CLEAN · auto dbt after ingest_salesforce · updated 11:06 · tier 1, sales', 'ok', 'Up to date', '2.3M rows',
        [['Built by', 'dbt, after ingest_salesforce'], ['Updated', '11:06']], ''),
      asset('RAW.CLOUD_API.APPLICATIONS', 'RAW table, loaded as is', 'RAW · ingest_cloud_api · updated 11:15 · product', 'ok', 'Up to date', '41M rows',
        [['Loaded by', 'ingest_cloud_api'], ['Updated', '11:15']], ''),
    ];
    const all = this.state.view === 'all';
    const rows = all ? look.concat(ok) : look;
    return {
      title: 'Assets', sub: 'Every table and model in Snowflake. RAW holds each source as loaded, CLEAN mirrors RAW table for table, SEMANTIC holds the joined models.',
      tiles: [['RAW tables', '640', 'from 118 ingestion jobs', 'idle'], ['CLEAN tables', '640', '1 failed check, 3 late', 'warn'], ['SEMANTIC models', '42', '2 held back or late', 'warn']],
      seg: { key: 'view', opts: [['all', 'All 1,322'], ['look', 'Need a look 9']] },
      card: { kind: 'rows', title: all ? 'All assets' : 'Assets that need a look', note: 'Problems first · open one for lineage and columns', rows, total: all ? 1322 : 9,
        tools: { search: 'Search 1,322 assets by name, column or tag', filters: [['Layer', 'All'], ['Source', 'All'], ['Tag', 'All']] } },
    };
  }
}
Assets.nav = 'assets';
Assets.hero = 'assets';
