/* Sample data for the prototype. Everything here is made up. */
(function () {
  // Small seeded random so the prototype looks the same on every load.
  let seed = 42;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const NOW = new Date('2026-12-16T05:40:00Z');
  const minsAgo = (m) => new Date(NOW.getTime() - m * 60000);

  const A = (key, layer, group, deps, extra) => Object.assign({
    key, layer, group, deps,
    kind: layer === 'source' ? 'python' : 'dbt',
    queue: layer === 'source' ? 'ingest-api' : 'dbt',
    partitions: 'daily',
    automation: layer === 'source' ? 'schedule' : 'eager',
    owner: 'data-platform',
    status: 'healthy',
    lastMins: 30 + Math.floor(rnd() * 240),
    slaMins: layer === 'semantic' ? 360 : 240,
    rows: Math.floor(5e4 + rnd() * 9e6),
    engine: 'temporal',
  }, extra || {});

  const assets = [
    A('src_crm_accounts', 'source', 'crm', [], { queue: 'ingest-api', schedule: 'Hourly at :05', description: 'Accounts pulled from the CRM API.' }),
    A('src_billing_invoices', 'source', 'billing', [], { queue: 'ingest-db', schedule: 'Daily 01:00 UTC', description: 'Invoices copied from the billing database.' }),
    A('src_support_tickets', 'source', 'support', [], { queue: 'ingest-api', schedule: 'Every 30 min', status: 'running', lastMins: 3, description: 'Tickets from the support desk API.' }),
    A('src_product_events', 'source', 'product', [], { queue: 'ingest-files', schedule: 'Hourly at :20', description: 'Event files dropped in S3 by the product.' }),
    A('src_marketing_leads', 'source', 'marketing', [], { queue: 'ingest-api', schedule: 'Daily 02:30 UTC', status: 'failed', lastMins: 190, description: 'Leads from the marketing automation API.' }),
    A('src_web_sessions', 'source', 'web', [], { queue: 'ingest-files', schedule: 'Hourly at :40', engine: 'shadow', description: 'Web analytics session exports.' }),

    A('clean_crm_accounts', 'clean', 'crm', ['src_crm_accounts'], { description: 'Deduplicated accounts with standard IDs.' }),
    A('clean_billing_invoices', 'clean', 'billing', ['src_billing_invoices'], { description: 'Invoices in one currency with status mapped.' }),
    A('clean_support_tickets', 'clean', 'support', ['src_support_tickets'], { status: 'waiting', description: 'Tickets with SLA fields and account IDs.' }),
    A('clean_product_events', 'clean', 'product', ['src_product_events'], { description: 'Typed events with bot traffic removed.' }),
    A('clean_marketing_leads', 'clean', 'marketing', ['src_marketing_leads'], { status: 'stale', lastMins: 1620, description: 'Leads matched to accounts where possible.' }),
    A('clean_web_sessions', 'clean', 'web', ['src_web_sessions'], { engine: 'shadow', description: 'Sessions joined to known users.' }),

    A('sem_customer_360', 'semantic', 'customer', ['clean_crm_accounts', 'clean_billing_invoices', 'clean_support_tickets', 'clean_product_events'], { status: 'waiting', description: 'One row per customer with revenue, usage and support health.' }),
    A('sem_revenue_daily', 'semantic', 'finance', ['clean_billing_invoices', 'clean_crm_accounts'], { description: 'Daily booked and recognised revenue by account.' }),
    A('sem_pipeline_funnel', 'semantic', 'marketing', ['clean_marketing_leads', 'clean_crm_accounts', 'clean_web_sessions'], { status: 'stale', lastMins: 1580, description: 'Lead to opportunity funnel by channel.' }),
  ];
  const byKey = Object.fromEntries(assets.map((a) => [a.key, a]));
  assets.forEach((a) => { a.children = assets.filter((b) => b.deps.includes(a.key)).map((b) => b.key); });

  // Checks
  const checkDefs = {
    source: [['row_count_not_zero', true], ['schema_matches_contract', true], ['freshness_under_sla', false]],
    clean: [['primary_key_unique', true], ['not_null_ids', true], ['accepted_values_status', false]],
    semantic: [['row_count_within_10pct', true], ['revenue_reconciles_to_billing', true], ['no_orphan_accounts', false]],
  };
  const checks = [];
  assets.forEach((a) => {
    checkDefs[a.layer].forEach(([name, blocking], i) => {
      let result = 'passed';
      if (a.key === 'src_marketing_leads' && i === 1) result = 'failed';
      if (a.key === 'clean_marketing_leads' && i === 2) result = 'warning';
      if (a.key === 'sem_revenue_daily' && i === 2) result = 'warning';
      if (a.status === 'waiting' || a.status === 'running') result = i === 0 ? 'passed' : 'pending';
      checks.push({ asset: a.key, name, blocking, result, lastMins: a.lastMins + 1,
        detail: result === 'failed' ? 'Column lead_source_v2 was added upstream and is not in the contract.' : result === 'warning' ? '12 rows outside the expected range.' : '' });
    });
  });

  // Partitions: 60 days per asset
  const partitions = {};
  assets.forEach((a) => {
    const days = [];
    for (let d = 59; d >= 0; d--) {
      const date = new Date(NOW.getTime() - d * 86400000).toISOString().slice(0, 10);
      let s = 'materialized';
      const r = rnd();
      if (r < 0.04) s = 'failed';
      else if (r < 0.09) s = 'missing';
      if (d === 0) s = a.status === 'running' ? 'running' : a.status === 'failed' ? 'failed' : a.status === 'waiting' ? 'missing' : 'materialized';
      if (a.status === 'stale' && d < 2) s = 'missing';
      if (a.key === 'clean_support_tickets' && d >= 18 && d <= 22) s = 'missing';
      days.push({ date, status: s });
    }
    partitions[a.key] = days;
  });

  // Runs (Temporal workflows)
  const triggers = ['schedule', 'eager', 'eager', 'backfill', 'manual'];
  const runs = [];
  for (let i = 0; i < 48; i++) {
    const a = pick(assets);
    const startMins = Math.floor(i * 11 + rnd() * 9);
    const trig = a.layer === 'source' ? (rnd() < 0.8 ? 'schedule' : 'manual') : pick(triggers.slice(1));
    let status = rnd() < 0.08 ? 'failed' : 'completed';
    if (i < 2) status = 'running';
    const dur = Math.floor(40 + rnd() * (a.layer === 'semantic' ? 900 : 420));
    const part = new Date(NOW.getTime() - (trig === 'backfill' ? Math.floor(rnd() * 30) : 0) * 86400000).toISOString().slice(0, 10);
    runs.push({
      id: `asset/${a.key}/${part}`,
      runId: Array.from({ length: 8 }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join(''),
      asset: a.key, partition: part, trigger: trig, status,
      startedAt: minsAgo(startMins), durationSec: status === 'running' ? null : dur,
      queue: a.queue, attempts: status === 'failed' ? 3 : (rnd() < 0.15 ? 2 : 1),
      priority: trig === 'backfill' ? 4 : trig === 'manual' ? 2 : 3,
    });
  }
  // Make sure the failing source has a failed run on top.
  runs.splice(2, 0, { id: 'asset/src_marketing_leads/2026-12-16', runId: '9f2c4ab1', asset: 'src_marketing_leads', partition: '2026-12-16', trigger: 'schedule', status: 'failed', startedAt: minsAgo(190), durationSec: 212, queue: 'ingest-api', attempts: 3, priority: 3 });

  const activityPlan = {
    source: ['ExtractToS3', 'CopyIntoStage', 'MergeIntoTable', 'RunChecks', 'EmitLineage'],
    clean: ['WaitForParents', 'DbtBuild', 'RunChecks', 'UploadDbtArtifacts', 'EmitLineage'],
    semantic: ['WaitForParents', 'DbtBuild', 'RunChecks', 'UploadDbtArtifacts', 'EmitLineage'],
  };

  // Backfills
  const backfills = [
    { id: 'bf-1042', assets: ['clean_support_tickets', 'sem_customer_360'], from: '2026-11-24', to: '2026-11-28', total: 10, done: 6, failed: 0, status: 'running', priority: 4, parallel: 3, by: 'Aman R', startedMins: 42 },
    { id: 'bf-1041', assets: ['src_product_events'], from: '2026-10-01', to: '2026-11-30', total: 61, done: 61, failed: 0, status: 'completed', priority: 5, parallel: 6, by: 'Priya S', startedMins: 1440 },
    { id: 'bf-1040', assets: ['clean_marketing_leads', 'sem_pipeline_funnel'], from: '2026-12-01', to: '2026-12-14', total: 28, done: 9, failed: 2, status: 'paused', priority: 4, parallel: 2, by: 'Dev K', startedMins: 300 },
  ];

  // Eager automation decisions
  const decisions = [
    { mins: 2, asset: 'sem_customer_360', action: 'waiting', reason: 'Parent clean_support_tickets is still running. Will start once it finishes.' },
    { mins: 4, asset: 'clean_support_tickets', action: 'debouncing', reason: 'Parent src_support_tickets updated. Holding 120 s to batch more updates.' },
    { mins: 18, asset: 'sem_revenue_daily', action: 'started', reason: 'Both parents updated for 2026-12-16. One run started for both changes.' },
    { mins: 19, asset: 'clean_billing_invoices', action: 'started', reason: 'Parent src_billing_invoices updated.' },
    { mins: 47, asset: 'clean_marketing_leads', action: 'skipped', reason: 'Parent src_marketing_leads failed a blocking check. Downstream held.' },
    { mins: 63, asset: 'sem_customer_360', action: 'started', reason: 'Three parent updates batched into one run.' },
  ];

  // Migration inventory (60 pipelines)
  const domains = ['crm', 'billing', 'support', 'product', 'marketing', 'web', 'finance', 'hr', 'partner', 'ops'];
  const entities = ['accounts', 'contacts', 'invoices', 'events', 'tickets', 'leads'];
  const pipes = [];
  domains.forEach((d) => entities.forEach((e) => pipes.push(`${d}_${e}`)));
  const migration = pipes.slice(0, 60).map((p, i) => {
    let stage = 'dagster';
    if (i < 14) stage = 'temporal';
    else if (i < 22) stage = 'shadow';
    const wave = i < 2 ? 'Pilot' : i < 14 ? 'Wave 1' : i < 30 ? 'Wave 2' : i < 46 ? 'Wave 3' : 'Wave 4';
    const parityRuns = stage === 'shadow' ? Math.floor(rnd() * 10) : stage === 'temporal' ? 10 : 0;
    const parity = stage === 'dagster' ? null : (stage === 'shadow' && rnd() < 0.25 ? 'mismatch' : 'match');
    return { name: p, wave, stage, parityRuns, parity, owner: pick(['Aman R', 'Priya S', 'Dev K']) };
  });

  // Run activity for the overview chart (last 24 hours)
  const hourly = Array.from({ length: 24 }, (_, h) => ({
    hour: h, ok: Math.floor(18 + rnd() * 26 + (h > 0 && h < 6 ? 14 : 0)), failed: rnd() < 0.3 ? Math.floor(1 + rnd() * 3) : 0,
  }));

  window.TDF_DATA = { NOW, assets, byKey, checks, partitions, runs, activityPlan, backfills, decisions, migration, hourly };
})();
