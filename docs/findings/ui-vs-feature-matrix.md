# Dispatch Board UI vs feature matrix and Dagster inventory

Checked 20 Dec 2026 against `ui/src/js` (merged in PR 6), the 51-row matrix in `site/index.html`, `design/feature-ui-plan.md` and the Dagster inventory (`context/dagster-custom-capabilities.md` in project files). Read from code, not run. **Made against `ui/` before the Dagster parity work (PR 8) landed; later UI changes are not reflected. Re-check before acting on the missing list.**

## Result
- 51 matrix rows: **20 covered, 14 partial, 13 missing, 4 need no UI** (rows 6, 18, 48, 50).
- Gaps 1 to 4 of the feature plan were approved on the old canvas but **never ported** to the Dispatch Board (`docs/status.md` said only 4 to 11 were open; that was wrong). Gap 2 is half there: hook lanes, a Trace link, and Priority and Code in the run header. Fan-out counts are missing.
- Dagster is covered where it is lists, runs, checks, backfills, quality, retention and alerts. It is weakest on **Automation (schedules and sensors), the global lineage graph, partition tools, typed run forms and per-job timeouts**.

## Matrix, row by row
Row numbers follow `site/index.html`. C covered, P partial, M missing.

| Status | Rows |
|---|---|
| C | 1 assets, 3 backfill, 8 schema drift, 17 re-run from failure, 19 pools, 21 rate limits, 25 pause, 27 bulk, 28 exit hooks, 29 code version, 30 to 34 checks, contracts, freshness, volume, health, 38 tags and catalog, 39 PII, 40 retention, 41 audit log, 51 smoke tests |
| P | 2 partitions (daily calendar only), 7 control table (Add source form, no table), 10 fan-out (lane type only, no counts), 11 schedules (text and Next column only), 13 table-updated trigger (label "After CLEAN updated"), 14 event trigger (label only), 20 priority (shown, not settable), 22 deadlines (freshness alert rule only, no run timeouts), 26 approvals (Approve button on Overview, no inbox), 35 lineage (2 hops on one asset), 43 cost (credits per job only), 44 OpenTelemetry (Trace link, no backend setting), 45 alert routing (rules yes, per-job switches no), 46 timeline (one run only) |
| M | 4 watermarks, 5 step cache, 9 file arrival "must arrive by", 12 business calendar, 15 overlap, 16 auto-pause, 23 predicted finish, 24 critical path, 36 column lineage, 37 OpenLineage (not in Settings), 42 site standards, 47 run archive, 49 typed run form (Run job has only job and code version) |

Plan vs build: `feature-ui-plan.md` lists 11 (schedules) and 35/36 (lineage) as "already in the UI". They are only partly there.

## Dagster features not in the UI
Beyond the matrix, from Dagster's own UI and the inventory:
1. **Automation page**: schedule and sensor list, start/stop, tick history, sensor cursor, "why did it not run". Covers rows 11, 13, 14. 70 schedules and 2 sensors need a home.
2. **Global asset lineage graph** with selection and search (the UI has one table-level map per asset). Dagster also groups assets by kind and group.
3. **Partition tools**: multi-dimension (date by region, used by web_governance), per-partition materialize, backfill "failed only", resume or retry a backfill.
4. **Launchpad**: typed config and tags per run (query_limit, full_refresh).
5. **Asset history**: materialization events and row counts over time. The asset page shows only the current state.
6. **Run extras**: re-run chosen steps, queued runs, run tags. Compute logs are skipped on purpose (Temporal stores none).
7. **Run monitoring**: start, cancel and max-runtime timeouts per job (Helm today). Job panel shows fixed "Retries 3".
8. **Observe forwarding backlog**: failed sends and parked records for manual recovery have no screen. The inventory calls this the most important piece to keep.
9. Not planned, probably fine for a local single-user tool: users and roles, API tokens.

## Suggested next steps
- Port gaps 1 to 3 into the Dispatch Board first (typed Run form, job panel facts, standards, fan-out). They were already approved.
- Add one **Automation** screen (schedules, sensors, triggers) and fold gaps 5 and 9 into it.
- Add the missing Settings rows: OpenLineage, OpenTelemetry backend, dbt.
- Add a global lineage page and an asset history tab.
- Add a small "Backlog" view for Observe parked records under Utilities.
