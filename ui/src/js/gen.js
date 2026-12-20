/* Sample data generator: grows the hand-written sample to a realistic size (132 jobs, long lists) so paging, search and
   filters have something to work on. Deterministic: the same numbers on every load. Remove when the control plane is wired in. */
(() => {
  const D = window.DF;
  let seed = 20261216;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('');
  const hh = () => String(Math.floor(rnd() * 11)).padStart(2, '0') + ':' + String(Math.floor(rnd() * 60)).padStart(2, '0');
  const SRC = ['hubspot', 'zendesk', 'stripe', 'netsuite', 'workday', 'marketo', 'jira', 'github', 'okta', 'pagerduty', 'datadog', 'segment', 'amplitude', 'mixpanel', 'braze', 'gong', 'outreach', 'docusign', 'zuora', 'coupa', 'concur', 'bamboohr', 'greenhouse', 'lever', 'slack_audit', 'sentry', 'launchdarkly', 'looker_usage', 'tableau_usage', 'snowflake_usage', 'aws_cur', 'gcp_billing', 'azure_cost', 'twilio', 'sendgrid', 'mailchimp', 'intercom_tickets', 'statuspage', 'confluence', 'asana', 'smartsheet', 'pendo', 'fullstory', 'hotjar', 'typeform', 'surveymonkey', 'qualtrics', 'bizible', 'sixsense', 'zoominfo', 'clearbit', 'linkedin_ads', 'google_ads', 'meta_ads', 'bing_ads', 'shopify', 'quickbooks', 'expensify', 'ramp', 'fivetran_log'];
  const OPS = ['check_freshness_t1', 'check_freshness_t2', 'check_volume', 'check_schema_drift', 'refresh_catalog', 'sync_openmetadata', 'sync_tags', 'export_lineage', 'vacuum_state_db', 'archive_run_history', 'prune_s3_staging', 'rotate_logs', 'warehouse_cost_report', 'credit_alert_digest', 'smoke_test_dev', 'smoke_test_prod', 'backfill_reaper', 'orphan_workflow_scan', 'dlq_replay', 'cert_expiry_check', 'pii_scan_raw', 'pii_scan_clean', 'apply_masking', 'retention_dry_run', 'audit_log_export', 'access_review', 'owner_coverage_check', 'contract_check', 'dbt_docs_publish', 'cost_per_job_rollup', 'worker_version_report', 'namespace_backup'];
  const TRIG = ['Hourly', 'Every 15 min', 'Daily', 'Every 3 hours', 'Daily 02:00', 'Weekly'];
  const mk = (name, kind, queue, writes, trig, note) => {
    const r = rnd(), k = r < 0.88 ? 'ok' : r < 0.94 ? 'warn' : r < 0.97 ? 'fail' : 'idle';
    return { name, kind, k, status: { ok: 'Succeeded', warn: 'Late', fail: 'Failed', idle: 'Paused' }[k], last: hh(), next: kind === 'dbt' ? 'After CLEAN' : trig, queue, tier: 1 + Math.floor(rnd() * 3), credits: kind === 'Operations' ? Math.floor(rnd() * 4) : Math.floor(rnd() * 30), trigger: trig, writes, note };
  };
  const jobs = [
    ...SRC.map((s) => mk('ingest_' + s, 'Ingestion', 'ingest-api', 'RAW.' + s.toUpperCase(), pick(TRIG), 'Loads with dlt into RAW as received.')),
    ...SRC.slice(0, 30).map((s) => mk('dbt_clean_' + s, 'dbt', 'dbt', 'CLEAN.' + s.toUpperCase(), 'After RAW updates', 'Mirrors RAW table for table, typed.')),
    ...OPS.map((o) => mk(o, 'Operations', 'ops', '—', pick(TRIG), 'Operations job on the ops queue.')),
  ];
  const runs = jobs.filter((j) => j.kind !== 'Operations').slice(0, 52).map((j) => {
    const id = hex(8), ok = j.k === 'ok' || j.k === 'idle';
    return [id, j.name, j.writes + (j.kind === 'dbt' ? '' : '.EVENTS'), ok ? 'ok' : j.k === 'warn' ? 'warn' : 'fail', ok ? 'Succeeded' : j.k === 'warn' ? 'Late' : 'Failed', j.last, Math.floor(rnd() * 9) + 'm ' + String(Math.floor(rnd() * 60)).padStart(2, '0') + 's', j.trigger === 'After RAW updates' ? 'After RAW updated' : 'Schedule', ok ? '' : j.k === 'warn' ? 'Source was late. Waiting for new data.' : 'Source returned 503 on all 5 attempts.'];
  });
  const TABLES = ['ACCOUNTS', 'CONTACTS', 'EVENTS', 'ORDERS', 'USERS', 'INVOICES'];
  const assets = SRC.slice(0, 30).flatMap((s) => {
    const t = pick(TABLES), r = rnd(), k = r < 0.9 ? 'ok' : 'warn', st = k === 'ok' ? 'Up to date' : 'Late';
    return [['RAW.' + s.toUpperCase() + '.' + t, 'RAW', 'ingest_' + s, 'updated ' + hh(), Math.floor(rnd() * 90 + 1) + 'M', k, st, 'product'], ['CLEAN.' + s.toUpperCase() + '.' + t, 'CLEAN', 'dbt after ingest_' + s, 'updated ' + hh(), Math.floor(rnd() * 90 + 1) + 'M', 'ok', 'Up to date', 'product']];
  });
  const checks = assets.filter((a) => a[1] === 'CLEAN').flatMap((a) => [
    ['not_null_id', 'Test', a[0], 'Blocking', hh(), 'ok', 'Passed', '', ''], ['row_count_within_5pct', 'Volume', a[0], 'Warning', hh(), rnd() < 0.9 ? 'ok' : 'warn', 'Passed', '', ''], ['fresh_by_0700', 'Freshness', a[0], 'Warning', hh(), 'ok', 'Met', '', ''],
  ]).map((c) => (c[5] === 'warn' ? [c[0], c[1], c[2], c[3], c[4], 'warn', 'Warning', '', 'Row count is 6% below the 7-day median.'] : c));
  const log = Array.from({ length: 36 }, (_, i) => {
    const t = '2026-12-16 ' + String(23 - Math.floor(i / 2)).padStart(2, '0') + ':' + String(Math.floor(rnd() * 60)).padStart(2, '0') + ':' + String(Math.floor(rnd() * 60)).padStart(2, '0') + 'Z', j = pick(jobs).name, who = pick(['aman', 'neha', 'priya', 'system']);
    const e = pick([['INFO', 'runs.rerun', `actor=${who} job=${j} from=failed_step status=done`], ['INFO', 'jobs.run', `actor=${who} job=${j} reason="manual run"`], ['INFO', 'assets.materialize', `actor=${who} asset=CLEAN.${j.toUpperCase()}`], ['WARN', 'jobs.schedule.pause', `actor=${who} job=${j} reason="source outage"`], ['INFO', 'jobs.schedule.resume', `actor=${who} job=${j}`], ['INFO', 'alerts.ack', `actor=${who} alert=${j}`], ['ERROR', 'checks.fail', `actor=system check=not_null_id asset=CLEAN.${j.toUpperCase()} blocking=true`]]);
    return [t, ...e];
  });
  D.gen = { jobs, runs, assets, checks, log };
  D.jobs = D.jobs.concat(jobs);
})();
