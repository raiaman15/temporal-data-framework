# Feature-by-feature UI plan

Goal: give every feature in the feature matrix (site/index.html, 51 rows) a place in the UI.
One gap at a time; Aman reviews each before the next.
Rule for every screen: few words, no repeated numbers, detail in the side panel or on hover.

## Already in the UI (no work needed)
Assets (1), partitions (2), backfills (3), schema drift (8), schedules (11), pause (25), re-run from failure (17),
bulk actions (27), pools and rate limits (19, 21: Workers > Limits), checks (30), contracts (31), freshness (32), volume (33),
asset health (34), lineage (35, 36), tags and catalog (38), PII (39), retention (40), audit log (41), alert rules (45), smoke tests (51).

## Not a UI feature
Connectors (6), durable state (18), OpenLineage events (37, shown in Settings), local dev and tests (50: CLI), what-if (48: skipped).

## Gaps, in build order (phase from the matrix)

| # | Gap (matrix row) | Where | Phase | Status |
|---|---|---|---|---|
| 1 | Typed run form (49); overlap (15), business calendar (12), auto-pause after failures (16), priority (20) | Jobs: side panel, Run now | 1 | Approved 18 Dec |
| 2 | Fan-out progress (10), exit hooks (28), pinned code version (29), trace link (44) | Run detail | 1 | Approved 18 Dec |
| 3 | Site standards: `tdf check` results per job (42) | Jobs: filter + panel | 1 | Approved 18 Dec |
| 4 | Sources control table (7) and incremental watermarks (4) | Jobs: Add source, job panel | 1 | In review |
| 5 | Triggers: file arrival with "must arrive by" (9), table updated (13), event or other job (14) | Jobs panel | 2 | Next |
| 6 | Approval and input gate inbox (26) | Overview, Run detail | 2 | |
| 7 | Cost per run and asset (43, today only per job) | Run detail, Asset detail | 2 | |
| 8 | Timeline view of runs (46) | Runs: tab | 2 | |
| 9 | Predicted finish (23) and critical path (24) | Run detail | 3 | |
| 10 | Step result cache (5) | Run detail | 3 | |
| 11 | Long-term run archive (47) | Runs: search older runs | 3 | |

## 1. Jobs (18 Dec)
- Removed: page subtitle, 3 summary tiles (counts already on the filter tabs), card title and note, switch columns.
- Table: Job, Last run, Next run, Credits 7d, Status. Type, trigger, target, queue, tier, owner on row hover.
- Side panel: one-line note only when something is wrong; 8 facts (writes, owner, retries, credits, if still running, calendar, auto-pause, priority); Schedule On/Paused; 3 switches.
- Run now: second panel with fields from the job's config model (load mode, tables) and an optional reason.
- Sample: ingest_clari is auto-paused after 3 failed runs.

## 2. Run detail (18 Dec)
- Fan-out step shows items, done, failed, how many at once, failures allowed.
- Exit hooks listed after the steps: on_success (auto dbt), on_failure (alert), finally (free pool slot).
- Timeline at the top (Aman, 18 Dec: like Dagster's run Gantt, no in-row bars): one lane per step, retries as separate segments, running segment animated, live "now" line; click a bar to open the step. Replaces the tiles; status and elapsed time sit in the timeline header, code version in the hero line.
- Actions panel links to Temporal and to the run's trace (OpenTelemetry backend from Settings).
- Card titles removed (the tab already names the list).
- Events tab (Aman, 18 Dec: no step logs, since Temporal stores none; show event history and full errors instead): one friendly row per step or action, newest first, raw event IDs in the panel; the running step comes from pending-activity info (attempt, last heartbeat, last failure). Step and event panels show the full last error with stack trace.
- Note: Temporal history keeps only the final attempt of a retried activity (pending info keeps the last failure). Showing every attempt on the timeline needs the framework's activity interceptor to record attempts in the state DB.

### Run detail rebuild (Aman, 18 Dec: "looking childish")
Own layout (design-gen/parts/run_main.html), no hero banner, tiles or pill tabs:
- Header: breadcrumb, job name, run ID, status badge; Temporal and Trace links; Cancel, Terminate, Re-run from failed step.
- Meta strip: started, duration, trigger, asset, code version, task queue, priority.
- Timeline: one lane per step, minute grid, failed tries red, running try animated, live now marker; click a lane to select the step.
- Lower panel: underline tabs (Steps, Events, Signals and queries); table on the left, detail pane on the right (facts, one-line error or input preview with View, controls for updates and signals). View opens a large modal (Aman, 18 Dec, like Dagster): error headline in red, numbered lines with stack frames highlighted, Copy and close.

## Detail pages (18 Dec)
- No hero banner on detail pages (Run detail, Asset detail, Credential rotation). They use a plain header: breadcrumb, title, one muted line, primary action. List pages keep the banner.

## Gap 3: standards on Jobs
- Jobs filter tab "Off standard N" lists jobs failing any `tdf check` rule.
- Job panel: "Standards · X of 9 pass", only the failing rules with the found value, then "Others pass" (or "All pass · tdf check, deploy vNN").
- Row hover adds "N standards failing".

## Gap 4: sources table and watermarks
- Jobs header action "Add source": connector, load mode, trigger. Opens a PR that adds one row to the sources table (no new code).
- Ingestion job panel: "Tables and watermarks" opens a second panel: source row, connector, cursor column, write mode, and each table with the point it is loaded up to.
- "Reset watermark…": pick tables and a reload point (1 day, 7 days, beginning), reason required. Merge keys keep the reload free of duplicates.
- Asset detail is unchanged: watermarks belong to RAW tables, which their ingestion job owns.
