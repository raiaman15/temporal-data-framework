# UI cleanup plan: built for 100+ jobs

Round 4 of the design. The goal is a standard UI with fewer screens and tabs, where every list works at scale and every control maps to something Temporal or the framework already does.

## Rules we now follow

- **Built for scale.** Every list has search, filters, paging (25 rows per page) and a count. No calendars, grids or graphs that draw every job.
- **Bulk changes.** Change many jobs, or act on many runs, in one action. You always review the list before anything changes.
- **Temporal-native controls only.** If the Temporal Python SDK has it, we show it. If it would need custom engineering, we drop it.
- **At most 3 tabs per page.** Asset detail has 4.
- **Detail in side panels.** Only runs and assets get their own detail page.

## New structure: 13 screens (was 22)

| Group | Page | Tabs | What it does |
|---|---|---|---|
| Monitor | Overview | Needs attention, Runs per hour | What needs you now; credits today |
| Monitor | Runs | Runs, Backfills | All runs with filters; batch re-run, cancel or terminate; backfills |
| Monitor | Run detail | Steps, Signals and queries | Re-run from failed step (reset), cancel, terminate |
| Monitor | Alerts | Sent, Rules | Alert history; 4 rules that cover every job |
| Data | Jobs | All, Need a look, Paused | One list of all jobs. Per job: auto dbt, Slack, PagerDuty, schedule running or paused, run now, credits. Bulk change |
| Data | Assets | All, Need a look | Catalog of RAW, CLEAN and SEMANTIC with filters by layer, source and tag |
| Data | Asset detail | Lineage, Columns, Partitions, Checks | Lineage around one asset; columns with tags, personal data and column lineage |
| Data | Quality | Need a look, All checks, Schema changes | Tests, freshness, volume and contracts in one list |
| Data | Governance | Retention, Personal data | Retention rules with dry run; personal data review |
| Operate | Workers | Task queues, Deployments, Limits | Deployments include smoke test results and the version ramp |
| Operate | Utilities (renamed 17 Dec) | Utilities, Credentials | Local tools with their own screens; Credential rotation is the first |
| Admin | Activity | none | Audit log with search and filters |
| Admin | Settings | Connections, Data layers, Alert channels | Temporal, Snowflake, OpenMetadata, 1Password; RAW, CLEAN, SEMANTIC naming; Slack, PagerDuty, Jira |

## What was removed or merged

| Was | Now | Why |
|---|---|---|
| Schedules page | Jobs: trigger column; pause, run now and backfill in the job panel | A schedule belongs to a job. One list scales; a second list does not |
| "Skip next run", "Hold" | Removed. Pause with a note (native Temporal schedule pause) | Skip-next is custom; pause is native |
| Next 30 days grid, Calendars tab | Removed. Excluded dates are set in code on the Temporal schedule | Does not scale to 100+ schedules |
| Automation page, reconciler log | Jobs trigger column ("Sensor: new files in S3", "After a CLEAN parent updates") | Custom engine, extra concept |
| Deadlines page | Freshness checks ("ready by 12:00") in Quality | Same thing with one concept less |
| Backfills page | Runs, Backfills tab | Backfills are runs |
| Cost page and budgets | Credits per job (7 days) on Jobs; credits today on Overview | Budgets were custom; the number is what matters |
| Smoke tests page | Workers, Deployments: results on each deploy | A smoke test is part of a deploy |
| Credentials page, internal job detail page | Internal jobs: Snowflake keys tab; steps in the side panel | Key rotation is an internal job |
| Migration page | Removed from the app | A one-time project, tracked in docs |
| Settings, Temporal features (12 switches) | Removed | The app uses what the SDK offers |
| Alerts, Channels tab, mute | Channels in Settings; mute removed | One place per setting |
| Governance, Lineage and Tags tabs | Asset detail, Columns and Lineage tabs | Lineage is read per asset |
| Run detail: pause, step timeout, Events tab | Removed. Full event history opens in Temporal UI | Pause is pre-release in Temporal; history is already in Temporal UI |
| Assets: schema-level lineage graph | Asset catalog list; lineage per asset | A graph of 100+ sources is unreadable |

## Temporal SDK calls behind the controls

- Schedules: pause or unpause with a note, trigger now, backfill, overlap policy, catch-up window.
- Runs: list with visibility queries, cancel, terminate, reset to a failed step, batch operations.
- Runs: signals, queries and updates that the job defines.
- Workers: task queue description, worker deployments and versioning (ramp, set current).

Framework features, built once on the base classes: auto dbt after load, partitions and backfills, checks (tests, freshness, volume, contracts), alert rules, retention, personal data, cost from Snowflake query tags, internal jobs.
