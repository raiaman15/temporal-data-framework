# Orchestrator comparison: what to add to the Temporal data framework UI

Researched 2026-12-16. Scope: about 60 ingestion pipelines on Snowflake, dbt (clean and semantic models), OpenMetadata, Kubernetes, self-hosted Temporal, and a local FastAPI UI.
Existing screens: Overview, Runs, Run detail, Backfills, Assets, Asset detail, Jobs, Internal jobs, Automation, Checks, Migration.

Legend: **Y** = built in. **P** = partial, or needs custom code or config. **N** = not built in. "(unconf.)" = I could not confirm it in a primary source during this research; the value comes from general product knowledge.

---

## 1. Feature matrix

| # | Capability | Airflow 3.x | AutoSys | Control-M | Prefect 3 | Dagster (+) | Argo WF | Temporal-native |
|---|---|---|---|---|---|---|---|---|
| 1 | Cron/interval schedules with time zone | Y (timetables) | Y | Y | Y | Y | Y (multiple schedules, IANA TZ) | Y (calendar and interval specs, TZ, jitter) |
| 2 | Business or holiday calendars and exclusion dates | P (custom timetable) | Y (standard, extended and exclusion calendars) | Y (calendars) | P (RRule) (unconf.) | P (custom schedule logic) | P (`when` expression) | Y via API (`exclude` calendar specs); **not in Temporal CLI or Web UI** |
| 3 | Data-aware or event triggers (asset updated, message, table update) | Y (assets, AssetWatcher with SQS) | P (job-status conditions, global variables) | Y (conditions and events) | Y (event triggers) | Y (declarative automation, sensors) | Y (Argo Events) | P (Signal-With-Start; you build the watcher) |
| 4 | File watcher with "fail if not arrived by" timeout | Y (sensors with timeout) | Y (FW job, `watch_file` and `term_run_time`) | Y (File Watcher job) | P (events and webhooks) | Y (sensors) | P (Argo Events) | N (build it as a sensor workflow) |
| 5 | Backfill from the UI | Y (scheduler-managed since 3.0) | P (unconf.) | P (order for past dates) (unconf.) | P | Y | N | Y (Schedule backfill API; not exposed in the Web UI) |
| 6 | Overlap policy per job | P (`max_active_runs`) | P | P | Y (deployment concurrency) | P | Y (`concurrencyPolicy`) | Y (Skip, BufferOne, BufferAll, CancelOther, TerminateOther, AllowAll) |
| 7 | Named shared resource pools or semaphores across jobs | Y (pools) | Y (virtual resources, renewable and depletable) | Y (quantitative and control resources) | Y (global concurrency limits) | Y (concurrency pools) | Y (semaphores and mutexes, DB-backed) | P (per-task-queue worker slots; a cross-workflow semaphore is a code pattern) |
| 8 | Priority | Y (`priority_weight`, weight rules) | P (unconf.) | Y | Y (work-queue priority) | P (run priority tag) | Y | Y (priority keys 1 to 5) |
| 9 | Rate limits and fair share | P (pools) | N | N | Y (rate limits with slot decay) | P | P | Y (queue RPS limit, fairness keys and weights) |
| 10 | SLA or deadline alerts (late start, must finish by, max or min runtime) | Y (Deadline Alerts, 3.1, experimental) | Y (`max_run_alarm`, `min_run_alarm`, `must_start_times`, `must_complete_times`, `term_run_time`) | Y (SLA Management, late-submission and run-too-long notifications) | P (metric triggers on duration and lateness, Cloud only) | Y+ (run time-limit alerts) | P (`activeDeadlineSeconds`) | P (timeouts end the run but send no alert) |
| 11 | Predicted completion time | P (`AVERAGE_RUNTIME` deadline reference) | P (forecast reports) | Y (expected run time from statistics, SLA estimated end) | N | N | P (estimated duration) (unconf.) | N |
| 12 | Critical path view | N | Y (critical path, iDash) | P (unconf.) | N | N | N | N |
| 13 | Freshness policies on data | N | N | N | P (proactive "absence of event" trigger) | Y (time-window and cron policies, warn and fail) | N | N |
| 14 | One health status per asset (rollup) | N | N | P | N | Y+ (Healthy, Warning, Degraded, Unknown) | N | N |
| 15 | Hold, ice, or skip one run without deleting the job | P (pause DAG) | Y (ON_HOLD, ON_ICE, ON_NOEXEC) | Y (hold, free, confirm) | Y (pause schedule or work queue) | P (stop schedule) | Y (`suspend`) | Y (pause schedule with a note; Workflow Pause is pre-release; Activity Pause is in public preview) |
| 16 | Human approval or input gate | Y (HITL operators, 3.1) | P (manual hold or release) | Y (confirmation jobs) | Y (`wait_for_input` with a typed form) | N | Y (suspend template) | Y as primitives (Signal or Update); no built-in form |
| 17 | Re-run only from the failure point ("repair") | Y (clear failed tasks) | P (force-start a job in a box) | Y (rerun) | P | Y (re-execute from failure) | Y (retry or resubmit) | Y (Reset to an event; Activity reset or unpause; update retry policy or timeouts while running) |
| 18 | Bulk actions selected by filter | P | P | Y | P | P | P | Y (batch cancel, terminate, signal, reset, delete, update-options by visibility query) |
| 19 | Auto-pause the schedule on failure | P (unconf.: max consecutive failed runs) | N | N | P (automation action) | N | Y (`stopStrategy`) | Y (pause-on-failure) |
| 20 | Code versioning (run pinned to the version it started on) | Y (DAG versioning, 3.0) | N | Y (Workload Change Manager, Jobs-as-Code) | P (deployment versions) | P (code versions, branch deployments) | P (GitOps) | Y (Worker Versioning: pinned or auto-upgrade, ramping, drainage) |
| 21 | Global audit log of operator actions | Y (`/eventLogs`, Audit Logs page) | P (unconf.) | Y | P (Cloud only) (unconf.) | P (unconf.) | N (only Kubernetes audit) | P (per-workflow event history with identity and reason; no global log) |
| 22 | Cost insights (warehouse credits per job or asset) | N | N | N | N | Y+ (Insights, Snowflake usage per asset) | N | N |
| 23 | Archive of logs and output with retention and search | P (remote logging) | P | Y (Workload Archiving, up to 7 years, compare runs) | N | P | Y (workflow archive) | Y (archival, when configured) |
| 24 | Site standards (naming and required-field rules) | P (cluster policies) | N | Y (site standards) | N | N | P (admission control) | N |
| 25 | Per-job notification and "if-action" rules | Y (notifiers and callbacks) | Y (alarm types, e-mail) | Y (If-Actions: notify, rerun, set OK, set variable) | Y (automations) | Y+ (alert policies) | P (exit handlers) | N |
| 26 | Calendar, Gantt, or timeline views | Y (calendar view and Gantt in grid, 3.1) | P (unconf.) | P (unconf.) | P (timeline) | P | P | P (event-history timeline per run) |
| 27 | What-if simulation | N | P (forecast) | Y (Forecast with what-if rules: downtime, run time, skip, priority) | N | N | N | N |

"Y+" means the feature is in Dagster+ (paid), not Dagster OSS.

---

## 2. Ranked shortlist: features to add (15)

Ordering rule: value for daily operation of about 60 Snowflake ingestion pipelines, divided by effort. The top items are low effort because Temporal already provides the primitive and only the UI or glue code is missing.

### 1. Pipeline SLAs: late start, must finish by, max and min runtime, with alert routing (Effort S/M)
- **What it is:** Per pipeline, define `must_start_by`, `must_finish_by` (a wall-clock time in a time zone), `max_runtime`, `min_runtime` (an "ended suspiciously fast, probably loaded zero rows" alarm), and an optional "average runtime + X%" rule. The UI shows On time, At risk, or Late badges on Overview, Jobs, and Runs, and sends alerts to Slack or e-mail.
- **Who has it:** AutoSys (`max_run_alarm`, `min_run_alarm`, `must_start_times`, `must_complete_times`, `term_run_time`), Control-M SLA Management, Airflow 3.1 Deadline Alerts (`DAGRUN_QUEUED_AT`, `DAGRUN_LOGICAL_DATE`, `FIXED_DATETIME`, `AVERAGE_RUNTIME`, with tiered callbacks), Kestra SLA (`MAX_DURATION`, `AVG_DURATION`, with behaviours FAIL, CANCEL, or NONE), and Dagster+ run time-limit alerts.
- **Why it matters here:** Downstream dbt semantic models and dashboards depend on ingestion landing by a fixed time. Today a run that hangs or arrives late is only noticed after the fact. The `min_runtime` alarm catches silent empty loads, which are common with API sources.
- **Temporal mapping:**
  - Each scheduled run carries the `TemporalScheduledStartTime` search attribute, so "late start" means the scheduled time plus a grace period has passed and no run is Running or Completed.
  - A single "SLA monitor" Temporal Schedule runs every 1 to 5 minutes, queries visibility with `ListWorkflowExecutions`, compares against SLA rows in the app's state DB, and sends alerts.
  - Hard stops map to `WorkflowExecutionTimeout` and `WorkflowRunTimeout`; Kestra's "FAIL or CANCEL" behaviour maps to Cancel.
  - The average runtime comes from closed executions' `StartTime` and `CloseTime`.

### 2. Data freshness policies and one health status per asset (Effort M)
- **What it is:** Per asset or Snowflake table: "must have a successful load within 26 h" (time window, with a warn threshold) or "fresh by 07:00 IST on weekdays" (cron deadline). Each asset gets a single status, computed as the worst of: last load result, check results, and freshness. The statuses are Healthy, Warning, Degraded, and Unknown. Overview becomes "12 degraded, 3 warning" with one-click filters.
- **Who has it:** Dagster freshness policies (time window or cron, warn and fail, preview, replaced freshness checks in 1.12), Dagster+ asset health status (worst-of rollup), and Prefect proactive triggers (fire when an expected event is absent).
- **Why it matters here:** Consumers care whether the table is fresh, not whether the workflow succeeded. A pipeline can succeed and still leave a table stale (upstream API returned nothing) or fail while the data is still fresh enough. This is the single most consumer-facing signal, and it can also be pushed to OpenMetadata as a quality or freshness indicator.
- **Temporal mapping:** Last successful materialization per asset and partition is already in the framework's state store. A freshness-evaluator Schedule writes status rows. Optionally, check freshness directly in Snowflake (`MAX(loaded_at)` or `INFORMATION_SCHEMA.TABLES.LAST_ALTERED`). No new Temporal primitive is needed.

### 3. Business calendars, holiday exclusions, and an "upcoming runs" calendar view (Effort S/M)
- **What it is:** Named, reusable calendars ("IN business days", "US market holidays", "month-end + 2 BD") that you attach to a pipeline's schedule. A 30-day calendar or heatmap shows the next runs, with holiday-skipped runs greyed out.
- **Who has it:** AutoSys (standard, extended, and exclusion calendars, with holiday rescheduling), Control-M calendars, and the Airflow 3.1 calendar view (rebuilt with filtering).
- **Why it matters here:** Finance and marketing sources often skip holidays or run on business-day offsets. Temporal supports this natively, but neither the Temporal CLI nor the Web UI exposes exclusions, so an operator cannot see or edit them today.
- **Temporal mapping:** `ScheduleSpec.calendars`, `ScheduleSpec.skip` (exclude calendar specs), `time_zone_name`, `jitter`, `start_at` and `end_at`. Store named calendars in the DB and compile them into the spec on save. For the preview, compute matching times from the spec (the Schedule describe call returns future action times), and render recent and upcoming runs.

### 4. Hold, Skip next, and Resume with a reason (the AutoSys ON_HOLD / ON_ICE pattern) (Effort S)
- **What it is:** Three buttons per pipeline:
  - **Hold:** do not run until released, then catch up.
  - **Skip next N runs:** like ON_ICE or ON_NOEXEC; the run counts as "skipped" for downstream dependencies.
  - **Resume.**
  Each action requires a short reason, which is shown as a banner.
- **Who has it:** AutoSys (ON_HOLD, ON_ICE, ON_NOEXEC), Control-M (hold, free), Argo (`suspend`), and Prefect (pause a schedule or a work queue).
- **Why it matters here:** This is the most common operator action during a source outage or a Snowflake maintenance window. With 60 pipelines, the reason banner prevents "who paused this and why?" confusion.
- **Temporal mapping:**
  - Hold maps to Schedule pause with `note`. Temporal keeps the note, and manual triggers still work while paused.
  - Catch-up on release maps to the `catchup_window` plus a one-off backfill of the held window.
  - Skip next N maps to a temporary exclude spec, or a memo flag the workflow checks at start that makes it complete as `skipped` and write a "skipped" event for downstream assets.
  - Run-level hold maps to Workflow Pause (pre-release; server v1.30+ with `frontend.WorkflowPauseEnabled`) or Activity Pause (public preview; server v1.28+). Put both behind a feature flag.

### 5. Re-run from the failure point, plus activity controls on Run detail (Effort S/M)
- **What it is:**
  - **Retry from failed step:** keep completed extract steps and redo only the failed load.
  - **Pause, unpause, or reset activity:** for a step hammering a broken API.
  - **Change retry and timeout on a live run:** for example, raise a step's timeout from 30 to 90 minutes on a large backfill.
- **Who has it:** Databricks "repair run", Airflow "clear failed tasks", Dagster "re-execute from failure", Argo retry and resubmit, and Control-M rerun.
- **Why it matters here:** Snowflake loads are often the expensive part. Re-running extraction just to redo a `COPY INTO` or a dbt step wastes both credits and API quota.
- **Temporal mapping:**
  - Workflow Reset to `LastWorkflowTask`, `FirstWorkflowTask`, or a specific event ID, with reapply of signals and updates.
  - Activity Operations: pause, unpause, reset, and update-options, in public preview, server v1.28+.
  - Show the reset points from `describe --reset-points` as a step list with a "Restart from here" button.

### 6. Bulk actions by filter, with a dry-run count (Effort S)
- **What it is:** From the Runs list, select by filter (for example "status=Failed AND pipeline=salesforce_* AND started>02:00") and then choose Reset, Cancel, Terminate, Signal, or Delete. The UI first shows "This will affect 37 runs" and requires a reason.
- **Who has it:** Temporal batch operations (`--query` on cancel, terminate, signal, reset, delete, and update-options), Control-M, and Airflow (partial).
- **Why it matters here:** After a bad deploy or a Snowflake outage, an operator needs to reset dozens of runs at once. Doing this one run at a time is the main reason people drop to the CLI.
- **Temporal mapping:** `StartBatchOperation` with a visibility query, preceded by `CountWorkflowExecutions` for the preview. Use `--jitter` on resets so recovered sources are not stampeded. Track batch job progress with `DescribeBatchOperation`.

### 7. Named resource pools and rate limits: Snowflake warehouse slots and source API limits (Effort M)
- **What it is:** Named pools such as `snowflake_LOAD_WH: 8 concurrent` or `salesforce_api: 5 req/s`. Pipelines declare which pools they use. The UI shows pool usage, waiting runs, and who holds each slot.
- **Who has it:** Airflow pools, AutoSys virtual resources (renewable and depletable), Control-M quantitative and control resources, Prefect global concurrency and rate limits (slot decay, leases, active/inactive toggle), Argo semaphores and mutexes (with a DB-backed option).
- **Why it matters here:** With 60 pipelines firing around the same hours, warehouse queuing and API throttling (HTTP 429) become the main failure causes. Pools turn "random failures" into "queued, slot 8 of 8 used".
- **Temporal mapping:**
  - **Rate limits:** task-queue `queue-rps-limit`, plus fairness keys (one fairness key per source system or warehouse) with weights and `fairness-key-rps-limit-default`. Fairness is enabled via `matching.enableFairness` on self-hosted.
  - **Concurrency:** worker `max_concurrent_activities` per dedicated task queue (for example a `snowflake-load` queue).
  - **True cross-workflow semaphore:** use the well-known "mutex or semaphore workflow" pattern (a long-lived workflow that grants slots via Signals or Updates), or a DB-row semaphore in the state store. Show usage from the state DB.

### 8. Priority classes on every run, with backfills low by default (Effort S)
- **What it is:** P1 to P5 on manual triggers, schedules, and backfills. The default is P3, and backfills default to P4.
- **Who has it:** Temporal priority keys (1 to 5, lower is higher, default 3, inherited by activities and children), Airflow `priority_weight`, Prefect work-queue priority, Argo, and Control-M.
- **Why it matters here:** It stops a 2-year backfill from starving the 06:00 business-critical loads that share workers.
- **Temporal mapping:** Set `Priority(priority_key=n)` at `start_workflow` or in the Schedule action. Combine with fairness keys from item 7.

### 9. Approval and input gates with a "Needs action" inbox (Effort M)
- **What it is:** A pipeline step can pause for "Approve full reload of 2 TB?", "Confirm schema change: 3 columns dropped", or "Enter the corrected file date". The UI shows a Needs-action inbox with a typed form, a timeout, and a default outcome.
- **Who has it:** Airflow 3.1 HITL operators (ApprovalOperator, HITLEntryOperator, HITLBranchOperator; `response_timeout` and `defaults`; REST API), Prefect `wait_for_input` (typed pydantic form), Control-M confirmation jobs, and Argo suspend/resume.
- **Why it matters here:** Destructive or expensive actions (full refresh, `TRUNCATE`, PII backfill, dropping columns flagged by schema drift) should have a human checkpoint. This is cheap to add on Temporal because waiting is free and durable.
- **Temporal mapping:** In the workflow, `await workflow.wait_condition(...)` with a timer for the timeout. The response arrives as a Workflow **Update** with a validator, so the UI gets a synchronous accept or reject (Signal is the fire-and-forget fallback). List pending gates via a search attribute such as `PendingApproval=true`. Record approver identity in the audit log (item 12).

### 10. Live run summaries and progress text (Effort S)
- **What it is:** Every run shows a one-line summary ("salesforce → RAW.SFDC.ACCOUNT, partition 2026-12-15") and live progress ("Loaded 1.2M of ~3M rows"). Each step shows a human label instead of the activity function name.
- **Who has it:** Temporal user metadata. Other tools approximate this with run notes or artifacts, for example Prefect artifacts (unconf.).
- **Why it matters here:** It makes Runs and Run detail readable without opening logs, and the same text shows up in the conventional Temporal UI.
- **Temporal mapping:** `static_summary` (200 bytes) and `static_details` (20 KB, Markdown) at start; `workflow.set_current_details()` for live progress; `summary=` on `execute_activity` and on timers.

### 11. Predicted completion and critical path for the morning batch (Effort M/L)
- **What it is:** For a group such as "Morning finance batch" (the ingestion plus dbt chain that must finish by 07:00), show an ETA with a confidence band, highlight the longest remaining chain, and flag "At risk" before the SLA is breached.
- **Who has it:**
  - Control-M SLA Management: expected run time from statistics, with estimated end time per service.
  - AutoSys: critical path and forecast reports.
  - Stonebranch: predictive critical path.
  - Redwood: predictive SLA early warnings with upstream-delay propagation.
- **Why it matters here:** It turns SLAs (item 1) from reactive to proactive. It is valuable once the SLA and freshness data exist, but it needs history and a dependency graph, so it comes after items 1 and 2.
- **Temporal mapping:**
  - Use the p50 and p90 duration per pipeline and step from closed executions (visibility `StartTime` and `CloseTime`, or the state DB).
  - Take the dependency graph from the asset lineage the UI already has, and compute the remaining critical path by longest path over p50 or p90 durations.
  - The SLA monitor workflow from item 1 recomputes this every few minutes.

### 12. Operator audit log (Effort S)
- **What it is:** A searchable log of who did what, when, why, and to which run or schedule: trigger, backfill, pause, reset, terminate, approve, edit calendar, and so on.
- **Who has it:** Airflow audit logs (UI page plus `/api/v2/eventLogs`), Control-M, and Prefect Cloud (unconf.).
- **Why it matters here:** The app runs on laptops with each engineer's own credentials. Without an audit table there is no shared record of manual interventions, which is especially important for internal jobs like Snowflake key rotation.
- **Temporal mapping:**
  - The FastAPI app writes an `audit_events` table in the state DB for every mutating call.
  - It also passes `identity` and `reason` in Temporal requests (terminate reason, reset reason, schedule pause note), so the event history in the Temporal UI agrees with the app's log.

### 13. Snowflake cost per pipeline, asset, and run (Effort M)
- **What it is:** Credits per run and asset, the top 10 most expensive pipelines, and the trend. Show this on Run detail, Asset detail, and an Insights card on Overview.
- **Who has it:** Dagster+ Insights (Snowflake usage attributed to assets and jobs). No other tool compared here has it natively.
- **Why it matters here:** Snowflake credits are usually the largest variable cost of the platform. Attributing them to pipelines finds runaway backfills and wasteful full refreshes.
- **Temporal mapping:** Activities set `QUERY_TAG` to a JSON string such as `{"wf": "<workflow_id>", "run": "<run_id>", "asset": "<asset>"}`. A daily Schedule aggregates `SNOWFLAKE.ACCOUNT_USAGE.QUERY_ATTRIBUTION_HISTORY` by query tag into the state DB. This covers warehouse compute only; idle time is not included. Data in ACCOUNT_USAGE arrives with a delay of up to a few hours (latency not confirmed in this research).

### 14. Deploy awareness through Worker Versioning (Effort M)
- **What it is:**
  - Run detail shows which code version (Build ID) it ran on.
  - A Deployments panel shows the current version, the ramping version and its percentage, and drainage status ("v41 still has 3 pinned runs").
  - Actions: Promote, Ramp 10%, and Roll back.
- **Who has it:** Airflow 3.0 DAG versioning (each run is tied to its DAG version), Control-M Workload Change Manager, and Temporal Worker Versioning.
- **Why it matters here:** On Kubernetes with frequent deploys, the first question during an incident is "which code did this run use?". Pinned versioning also removes most non-determinism risk on short ingestion workflows.
- **Temporal mapping:** Worker Deployment and Version (`deployment_name` + `build_id`), `Pinned` versioning behaviour for ingestion workflows, current and ramping versions, and drainage status. Requires Temporal Server 1.29.1+, UI 2.38+, and Python SDK 1.11+. To recover from a bad rollout, combine this with batch reset (item 6).

### 15. File and table arrival triggers with "must arrive by" (Effort M)
- **What it is:** A reusable sensor: "start pipeline X when `s3://…/sales_*.csv` (or an R2 key, or a Snowflake table's `LAST_ALTERED`) changes; alert if nothing has arrived by 09:00." This extends the existing Automation screen.
- **Who has it:** AutoSys FW jobs (`watch_file`, `watch_interval`, `term_run_time`, and a `MUST_START_ALARM`), Control-M File Watcher, Databricks file-arrival and table-update triggers, and Airflow AssetWatchers on SQS.
- **Why it matters here:** Partner drops and SFTP or S3 feeds are typical ingestion sources. A schedule that runs before the file has landed causes most "succeeded with zero rows" incidents.
- **Temporal mapping:** A long-running sensor workflow polls with durable timers and uses continue-as-new periodically. On arrival it calls Signal-With-Start, or `start_workflow` with an idempotent workflow ID per file. Alternatively, S3 event notifications go to SQS, and a small listener sends Signal-With-Start. The deadline alarm reuses the SLA monitor from item 1.

**Suggested sequencing:**
- **Wave 1 (S, mostly UI over existing Temporal APIs):** items 4, 6, 5, 8, 10, 12, and 3.
- **Wave 2:** items 1, 2, 7, 9, and 15.
- **Wave 3:** items 13, 14, and 11.

**Temporal UI link:** In every view, deep-link to the conventional Temporal Web UI for the event-history viewer, call stack, queries, and archive, rather than rebuilding them. The Temporal UI already has saved views, Start Workflow and "Start like this one", the Task Failures view, history download, and codec-server decoding (docs.temporal.io/web-ui).

---

## 3. Explicitly NOT worth adding (keep the UI lean)

| Feature | Seen in | Why skip |
|---|---|---|
| What-if forecast simulation (downtime, run-time, and priority rules) | Control-M Forecast | High build cost; it pays off at thousands of jobs. For 60 pipelines, the "upcoming runs" calendar (item 3) plus the ETA (item 11) cover 90% of the need. |
| Proprietary job language or a drag-and-drop DAG editor | AutoSys JIL, Control-M Planning, Kestra YAML editor | The framework is code-first (Python plus dbt). A second definition surface splits the source of truth. Keep definitions in git and show them read-only. |
| Box jobs and nested containers | AutoSys | The asset graph and pipeline groups (the "service" in item 11) already express grouping. Boxes add confusing status inheritance; even AutoSys warns about ON_ICE inside boxes. |
| Depletable resources and global variables as triggers | AutoSys | Niche. Renewable pools plus rate limits (item 7) cover warehouse and API contention. |
| Full site-standards rule engine | Control-M (needs Workload Change Manager) | Replace it with a pydantic or CI lint on pipeline definitions (naming, owner, SLA required). It is cheaper and lives in the PR. |
| Workload archiving with 7-year retention and output diff | Control-M | Temporal archival (if enabled), Kubernetes log shipping, and Snowflake `QUERY_HISTORY` already hold this. Link out instead. |
| Branch deployments and per-PR environments in the UI | Dagster+ | The app runs locally against a chosen Temporal namespace; a namespace switcher (dev, stg, prod) is enough. |
| Column lineage or a full data catalog | Dagster+ catalog | OpenMetadata already owns this. Deep-link from Asset detail to the OpenMetadata entity. |
| Generic event-automation builder (compound and sequence triggers, metric triggers) | Prefect automations (metric triggers are Cloud only) | Powerful but hard to reason about. Keep the existing eager and sensor modes plus SLA and freshness alerts. |
| Step-level result caching or memoization | Flyte, Argo | Ingestion must be idempotent loads with dbt incrementals. Caching adds stale-data risk. Temporal already avoids re-running completed activities within a run, and Reset covers retries. |
| Per-step Kubernetes pods and an artifact repository | Argo | This is an execution-model concern, not a UI feature. Workers already run on Kubernetes. |
| AI anomaly prediction and auto-remediation | Redwood, Stonebranch marketing | This is a later phase; simple p90-based "at risk" logic (item 11) gets most of the value. |
| Rebuilding the Temporal event-history viewer, stack trace, query console, and codec | Temporal Web UI | Already there. Link to it from the header and from each run. |
| i18n, themes, favourites, RBAC matrix | Airflow 3.1 | Not valuable for a local, single-team tool. Favourites or pinned pipelines is the one cheap exception. |

---

## Sources

Airflow
- Deadline Alerts: https://airflow.apache.org/docs/apache-airflow/3.3.1/howto/deadline-alerts.html
- SLA to deadlines migration: https://airflow.apache.org/docs/apache-airflow/3.1.0/howto/sla-to-deadlines.html
- HITL operators: https://airflow.apache.org/docs/apache-airflow/3.4.1/tutorial/hitl.html
- Airflow 3.0 announcement: https://airflow.apache.org/blog/airflow-three-point-oh-is-here/
- Airflow 3.1.0 announcement: https://airflow.apache.org/blog/airflow-3.1.0/
- Priority weights: https://airflow.apache.org/docs/apache-airflow/3.2.2/administration-and-deployment/priority-weight.html
- Audit logs: https://airflow.apache.org/docs/apache-airflow/3.4.1/security/audit_logs.html

AutoSys
- E-mail notification and run-time alarms: https://knowledge.broadcom.com/external/article/385175/autosys-email-notification-on-failure-an.html
- File watcher timeout and alarms: https://knowledge.broadcom.com/external/article/433958/need-a-filewatcher-job-to-fail-and-an-al.html
- Job states, sendevent, and calendars: https://docs.jst.oit.umn.edu/Autosys/autosys-self-help
- Virtual resources: https://ftpdocs.broadcom.com/cadocs/0/CA%20Workload%20Automation%20AE%20Release%2011%203%206%20-%20Public%20Access-ENU/Bookshelf_Files/HTML/Resources/global_and_machine_level_virtual_resources.html
- Forecast reports: https://academy.broadcom.com/automation/autosys/courses/generating-forecast-reports-for-scheduled-jobs
- Critical path in boxes: https://knowledge.broadcom.com/external/article/400140/the-icon-of-critical-path-is-not-present.html

Control-M
- Forecast: https://documents.bmc.com/supportu/9.0.22/en-US/Documentation/Forecast.htm
- SLA Management: https://documents.bmc.com/supportu/9.0.20/help/Main_help/en-US/681.htm
- Site standards: https://documents.bmc.com/supportu/API/Monthly/en-US/Documentation/API_CodeRef_SiteStandards.htm
- Quantitative resources: https://documents.bmc.com/supportu/ctmweb/help/9.0.20/en-US/QuantitativeResources.htm
- Job actions: https://documents.bmc.com/supportu/API/Helix/en-US/Documentation/Job_actions.htm
- Workload Archiving: https://documents.bmc.com/supportu/9.0.22/en-US/Documentation/Workload_Archiving.htm

Prefect
- Global concurrency and rate limits: https://www.prefect.io/docs/v3/concepts/global-concurrency-limits
- Event triggers: https://docs.prefect.io/v3/concepts/event-triggers
- Interactive workflows (pause and input): https://www.prefect.io/docs/v3/advanced/interactive
- Work pools: https://www.prefect.io/docs/v3/concepts/work-pools

Dagster
- Asset health status: https://dagster.io/docs/guides/observe/asset-health-status
- Freshness policies: https://dagster.io/docs/guides/observe/asset-freshness-policies
- Insights: https://dagster.io/docs/guides/observe/insights
- Alert policy types: https://dagster.io/docs/guides/observe/alerts/alert-policy-types

Argo Workflows
- Synchronization: https://argo-workflows.readthedocs.io/en/latest/synchronization/
- Cron workflows: https://argo-workflows.readthedocs.io/en/latest/cron-workflows/

Temporal
- Schedules: https://docs.temporal.io/schedule
- Activity operations: https://docs.temporal.io/activity-operations
- Workflow Pause: https://docs.temporal.io/encyclopedia/workflow/workflow-pause.md
- Task queue priority and fairness: https://docs.temporal.io/develop/task-queue-priority-fairness
- Worker Versioning: https://docs.temporal.io/production-deployment/worker-deployments/worker-versioning
- CLI workflow commands: https://docs.temporal.io/cli/command-reference/workflow.md
- Batch operations primer: https://keithtenzer.com/temporal/Temporal_Batch_Operations_Primer/
- Web UI: https://docs.temporal.io/web-ui
- Enriching the UI (Python): https://docs.temporal.io/develop/python/platform/enriching-ui

Others
- Kestra SLA: https://kestra.io/docs/workflow-components/sla
- Databricks job triggers and repair runs: https://docs.databricks.com/aws/en/jobs/triggers.md
- Redwood SLA monitoring: https://www.redwood.com/feature/sla-monitoring/
- Stonebranch analytics and observability: https://stonebranch.com/feature/analytics-and-observability
- Snowflake cost attribution: https://docs.snowflake.com/en/user-guide/cost-attributing

**Not researched in depth:** Mage, Azure Data Factory, and Flyte beyond caching. Nothing in them changed the shortlist.
