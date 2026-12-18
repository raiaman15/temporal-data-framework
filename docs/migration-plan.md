# Dagster to Temporal migration plan

Dec 15, 2026 · @Aman

## Recommendation

Move all 60 pipelines to self-hosted Temporal, and rebuild Dagster's data features as a reusable data framework for Temporal, built in-house, that reports into your existing OpenMetadata.

- **Temporal does the running:** durable execution, retries, timeouts, long-running and event-driven ingestion, per-source rate limits.
- **The asset layer adds what Dagster gave you:** assets, partitions, backfills, asset checks, sensors, declarative automation and dbt runs. You use all of them today, so all of them need a home.
- **Built as a framework, not glue code:** its own repository, Python SDK, workers and data UI, so other teams can adopt it later. About 60 existing ingestion pipelines are its first users.
- **OpenMetadata becomes the asset and lineage UI:** it accepts OpenLineage events over HTTP and ingests dbt artifacts, so no new catalog is needed.
- **A small data UI replaces the Dagster UI:** asset graph, asset detail with partitions and checks, backfills and eager automation, with links out to the Temporal UI, OpenMetadata and Grafana. See the [UI mockup](https://claude.ai/artifact/HvMo74QQk8GpukmP74mYK3).
- **Migrate pipeline by pipeline:** shadow-run each one against Dagster, compare the output, then cut over. Dagster goes off after the last of the 60.

## What we know, and what is still open

Your answers fix the scope: a full move to self-hosted Temporal for 60 pipelines, with OpenMetadata as the catalog.

| Topic | Answer | What it means for the plan |
| --- | --- | --- |
| Pipelines | 60 | Migrate in waves; templates per source type matter more than any one pipeline |
| Data size | MBs to GBs per run | Fits Temporal well if data goes through S3, never through Temporal; heartbeat the GB-sized activities |
| Dagster features | All of them, Dagster OSS | Every gap in the feature map must be closed, including declarative automation and dbt |
| Engine | Temporal only (company decision) | No hybrid; option B below is out |
| Hosting | Self-hosted | No Cloud bill, but your team runs the Temporal Server and its databases |
| Catalog | OpenMetadata already in place | Lineage and asset views go there; no Marquez or DataHub |
| Tenancy | Not per customer | Fairness keys are optional; priority and rate limits still help |
| Dagster UI users | Engineers only | A small data UI covers assets, partitions and backfills; Temporal UI, Grafana and OpenMetadata cover the rest |
| Warehouse | Snowflake | Load from an S3 stage with COPY INTO, run long statements as async queries, tag every query with its workflow ID |
| dbt | Runs from Dagster; every ingestion has a clean model, then semantic models that join sources | Clean models run right after their load; semantic models wait on several sources, so wave order matters |
| Automation | Eager, on dbt models | The reconciler needs only the eager rule; no cron or freshness conditions to rebuild |
| Kubernetes | Run by a common platform team | Agree early who owns the Temporal release, its PostgreSQL, upgrades and on-call |
| End state | Dagster switched off completely | The cross-engine bridge is temporary; phase 4 removes it with Dagster |
| Team | 3 engineers, LLM-assisted | One builds the platform, two convert pipelines; tests and data diffs check the LLM's conversions |

**Still open**

- [ ] Is there a target date for switching off Dagster? The gates hold either way, but a date sets how many pipelines each wave must move.

## Two different models

Dagster asks "what data should exist?"; Temporal asks "what code must finish, no matter what fails?". Everything data-aware in Dagster has to be rebuilt as a convention on top of Temporal.

- **Dagster:** you declare assets (tables, files) and their dependencies. Runs are just how assets get made. The UI is built around the asset graph.
- **Temporal:** you write workflows (orchestration code that must be deterministic) and activities (normal code that does I/O). Temporal stores every step as an event history, so a crashed workflow resumes exactly where it stopped.

| Dagster term | Closest Temporal term |
| --- | --- |
| Asset | A workflow or activity plus a lineage event (no native concept) |
| Op | Activity |
| Job | Workflow |
| Run | Workflow execution |
| Partition | Workflow input plus a workflow ID such as `ingest:salesforce:2026-12-15` |
| Schedule | Schedule |
| Sensor | Signal, Signal-With-Start, or a poller workflow with timers |
| Resource | Objects injected into the worker at start-up |
| IO manager | Claim check: write data to S3, pass the URI |
| Code location | Worker deployment listening on a task queue |

## Feature map

Temporal matches or beats Dagster on running code; the large gaps are all about data awareness: assets, lineage, catalog and automation driven by data freshness.

| Dagster feature | Temporal equivalent | Gap | How to close it |
| --- | --- | --- | --- |
| Software-defined assets | None | Large gap | Asset layer: an `@asset` decorator that registers name, deps, partitions and checks, and wraps a workflow |
| Asset graph and lineage | None | Large gap | Emit OpenLineage events from activities to OpenMetadata's OpenLineage endpoint |
| Asset catalog and metadata | Search attributes (indexed fields on runs) | Large gap | OpenMetadata; send schema as OpenLineage facets and register each pipeline once through its API |
| Declarative automation (run when upstream is fresh) | None | Large gap | Asset reconciler workflow that starts stale downstream assets when an upstream completes (see Target architecture) |
| dbt integration | None | Large gap | Run dbt build as an activity per model group; send dbt artifacts to OpenMetadata's dbt connector |
| Partitions | Workflow input plus a deterministic workflow ID | Small gap | Partition registry table: status per asset and partition |
| Backfills with UI | Schedule backfill for time ranges | Small gap | Backfill workflow that fans out child workflows with a concurrency cap |
| Run UI | Temporal Web UI: list, search, event history, stack trace, reset, schedules | Small gap | Add Grafana boards and a partition-status view |
| Asset checks | Any activity can validate | Small gap | Run Soda, Great Expectations or Pandera as an activity; fail before publish to block |
| Resources and IO managers | Worker-level dependency injection; claim check | Small gap | Shared `resources` module; pass S3 URIs, never data |
| Alerts and metrics | SDK Prometheus metrics, OpenTelemetry tracing | Small gap | Grafana alerts on failures, latency and backlog |
| Schedules | Schedules: cron or intervals, overlap policy, pause, trigger, backfill, jitter | No gap | Use as is |
| Sensors | Signals, Signal-With-Start, timer-based pollers | No gap | Small library of trigger patterns |
| Local dev and tests | Dev server, time-skipping test env, replay tests | No gap | Use as is |
| Deployments | Worker Versioning, generally available since March 2026 | Temporal better | Pin short ingestion workflows to their version |
| Retries and failure handling | Retry policy and four timeout types per activity; pause, reset and edit a failing activity (public preview) | Temporal better | Use as is |
| Concurrency and rate limits | Worker slots, task queue rate limits, priority and fairness keys (generally available since May 2026) | Temporal better | Protect each source with its own queue and limits |
| Long-running and event-driven work | Durable timers, signals, updates, queries, continue-as-new | Temporal better | Use as is |

Gap column: how much you have to build to match Dagster.

## Where Temporal is weaker, and the hybrid option

Temporal is the better engine for ingestion, but it costs more code and gives a less data-friendly UI, and with Temporal as the only engine these are work to plan for, not reasons to split.

**Where Temporal is weaker**

- **No data awareness:** no assets, lineage, freshness or catalog. You build or buy these.
- **Determinism rules:** workflow code cannot do I/O, read the clock or use random values directly. The Python SDK runs workflows in a sandbox that catches many mistakes, but the team must learn the rules.
- **Size limits:** 2 MB per payload and 4 MB per gRPC request. Data must go through S3, not through Temporal.
- **History limits:** a run is capped at 51,200 events or 50 MB, with a warning at 10,240 events or 10 MB. Long pollers and big fan-outs need continue-as-new or child workflows.
- **UI for engineers:** the Temporal UI shows runs and event histories, not tables and partitions.
- **More code to change:** code changes to running workflows need versioning discipline.

**Where Temporal is stronger**

- Runs survive worker crashes and deploys and resume mid-step.
- Long ingestions can checkpoint progress through heartbeats and resume from the last cursor.
- Event-driven and long-lived work (CDC loops, webhooks, polling with waits) is natural.
- Priority, fairness and per-key rate limits protect fragile sources and noisy tenants.

**Three options**

| Option | What runs where | Pick it when |
| --- | --- | --- |
| A. Full move (chosen) | Temporal plus asset layer plus catalog | Dagster runs mostly ingestion, and you want one engine |
| B. Split | Temporal for ingestion; Dagster keeps transforms and records ingestion results as external assets | Dagster also runs dbt or many transforms, and analysts use the asset graph |
| C. Dagster on top | Dagster ops start Temporal workflows | Short-term bridge only; two engines to run, which adds cost and confusion |

The team has chosen Temporal only, so option A is the plan. B and C stay here as a record of the trade-off: they would have kept dbt and declarative automation in Dagster, and now both must be rebuilt on Temporal.

## Target architecture

Triggers start workflows in Temporal; workers on Kubernetes do the I/O and, through a shared asset layer, report lineage, partition status and metrics to three places people can look.

```mermaid
flowchart TB
  subgraph T[Triggers]
    S[Schedules]
    E[Events and sensors]
    B[Backfills and reruns]
  end
  TS["Temporal Service<br/>self-hosted on Kubernetes"]
  subgraph W[Worker pools, asset layer SDK in every worker]
    Q1[ingest-api]
    Q2[ingest-db]
    Q3[ingest-files]
  end
  subgraph O[Outputs]
    DS["S3 and Snowflake"]
    OM["OpenMetadata<br/>lineage, assets, dbt"]
    PR[Partition registry]
    MA[Metrics and alerts]
  end
  T --> TS --> W
  W --> DS
  W --> OM
  W --> PR
  W --> MA
```

Data never travels through Temporal: activities read from sources, write to S3 and the warehouse, and hand only URIs back to the workflow.

**The asset layer (a small internal Python package)**

- `@asset(name, deps, partitions, checks, automation)` registers an asset and generates its materialize workflow.
- On success it sends an OpenLineage COMPLETE event, with input and output datasets and a schema facet, to OpenMetadata's `/api/v1/openlineage/lineage` endpoint.
- It writes `asset, partition, status, run_id, updated_at` to a Postgres partition registry; the data UI shows it as a partition grid, and Grafana alerts on it.
- A `Backfill(asset, from, to)` workflow reads the registry, finds missing or failed partitions, and starts one child workflow per partition with a cap on parallel runs.
- Checks run after the load and before publish (staging then swap). A blocking check fails the workflow, so bad data never reaches the published table.
- It sets search attributes (`asset`, `partition`, `source`) so the Temporal UI filters by data, not only by workflow type.

**OpenMetadata details to plan for**

- The OpenLineage endpoint does not create pipeline entities. Register each of the 60 pipelines once through the OpenMetadata API, or edges land without a pipeline link.
- Only COMPLETE events are processed by default, so send START and FAIL for your own metrics, not for lineage.
- A 200 response can still hold zero edges when a dataset name does not match a table. Log the response and alert on zero edges.
- Map your dataset namespaces to OpenMetadata database services once, so names resolve to existing tables.
- OpenMetadata's Snowflake connector can also read lineage from Snowflake query history, a useful cross-check on what the asset layer reports.

**Declarative automation on Temporal (the largest custom piece)**

- You use one condition, eager, on dbt models: a model runs when any parent updates, as long as no parent is missing and none is still running.
- When an asset partition completes, its workflow signals a long-running `AssetReconciler` workflow (signal-with-start, so it always exists).
- The reconciler reads the graph from dbt's `manifest.json`, waits a short window so several parent updates batch into one run, then starts `DbtBuild` for the affected models with deterministic workflow IDs, so a model never runs twice at once.
- If a parent is still running, it waits for that parent's signal instead of starting a partial build.
- A Temporal Schedule wakes it on a fixed interval only as a safety net for missed signals; there are no cron or freshness rules to build.
- It calls continue-as-new on a regular cycle to keep its history small.

**dbt on Temporal**

- A `DbtBuild` activity runs `dbt build --select <group>` with the dbt-snowflake adapter in a worker image, heartbeating while it runs.
- Clean models run right after their own load, in the same pipeline workflow. Semantic models join several sources, so the reconciler runs them when any clean parent updates.
- Failed dbt tests fail the activity, which blocks downstream assets the same way a blocking asset check does.
- Set dbt's `query_tag` to the workflow ID, so any slow or costly Snowflake query traces back to its run.
- The activity uploads `manifest.json`, `catalog.json` and `run_results.json` to S3; OpenMetadata's dbt connector reads them for model lineage, descriptions and test results.
- Start with one activity per selector group; split to one per model only if you need per-model retries.

## Patterns for ingestion on Temporal

Keep workflows thin and deterministic, make every activity safe to run twice, and pass references instead of data.

**Shape of the code**

- **Workflow = plan, activity = work:** the workflow decides order, fan-out and waits; every API call, query and file write is an activity.
- **Activity size:** one activity per unit you would want to retry on its own, such as one page range, one table or one file. Not one per row (history grows too fast), not one per pipeline (a failure redoes everything).
- **Claim check:** activities write to S3 and return the URI. Never return data frames or big JSON.
- **Child workflows for fan-out:** one child per table or partition. Start them in batches, because a run can hold at most 2,000 pending activities or children by default.

**Reliability**

- **Idempotent writes:** activities can run more than once. Use MERGE or upsert, or write to a staging path and swap atomically. Use `workflow_id + partition` as the dedupe key.
- **Workflow ID = business key:** for example `ingest:salesforce:accounts:2026-12-15`. Temporal refuses a second open run with the same ID, which stops duplicate runs of a partition.
- **Heartbeat long activities:** send progress (cursor, offset, last file) in the heartbeat. On retry, read the last heartbeat and resume from there. Always set a heartbeat timeout on these activities.
- **Timeouts:** always set start-to-close; add schedule-to-close for an overall deadline.
- **Retry policy per error type:** back off on rate limits and timeouts; mark auth errors and bad data as non-retryable so they fail fast.
- **Continue-as-new:** long-lived pollers and CDC loops restart themselves with fresh history before the 10,240-event warning.
- Run long Snowflake statements (COPY INTO, MERGE, dbt) as async queries. Keep the query ID in the heartbeat details, so a retried activity polls that query again instead of starting a second one.

**Control and fairness**

- **Task queue per source family or resource profile:** for example `ingest-api`, `ingest-db`, `ingest-bulk`. Size each worker pool separately.
- **Protect sources:** cap worker concurrency and set task queue rate limits so one source's API quota is never exceeded.
- **Priority and fairness:** give urgent pipelines a higher priority key (1 to 5). Fairness keys are optional because pipelines do not run per customer; add one per source only if a big source starves the others.
- **Signals, updates, queries:** pause a source, change a cursor or batch size, or ask "how far along are you?" without redeploying.
- **Search attributes:** tag every run with `source`, `asset`, `partition` and `tenant` so the Temporal UI can filter by them.

**Change and security**

- **Worker Versioning:** pin short ingestion workflows to the version they started on; use the patching API only for long-lived workflows.
- **Replay tests in CI:** replay recent production histories against new code to catch non-deterministic changes before deploy.
- **Encrypt payloads:** optional when self-hosted, since payloads stay inside our own network; add a payload codec only if security wants Temporal's database encrypted at the field level.
- **Metrics and traces:** turn on SDK Prometheus metrics and the OpenTelemetry interceptor from day one.

## Jobs and internal jobs

The framework has two kinds of job beside assets: jobs that run on Temporal workers, and internal jobs that run only on an engineer's own machine with credentials from 1Password.

**Jobs (run on Temporal workers)**

- A job is a named unit of work with a trigger, retries, alerts and run history, like a Dagster job.
- **Data job:** `@job(assets=[...])` selects assets and runs their materialize workflows in graph order. Lineage, partitions and checks work as for any asset run.
- **Operations job:** `@job` with no assets, for upkeep such as rotating source API tokens, dropping old shadow schemas, pruning the partition registry or checking worker health. It gets the same schedules, retries and run history, and sends no lineage events.
- Each job is a Temporal workflow (`AssetJob/<name>` or `OpsJob/<name>`) on its own task queue. Operations jobs use an `ops` queue so they never compete with ingestion.
- The data UI lists every job with its kind, what it runs, its trigger and its last run. A side panel shows the assets it builds, recent runs, task queue and owner.

**Internal jobs (run only on your machine)**

The data UI mostly runs locally, so it can also start local jobs that must never run on shared workers, such as credential rotation that needs admin rights.

- Each internal job is a Python file `jobs/internal/<name>.py` plus `jobs/internal/<name>.env`. The .env file holds 1Password secret references (`op://<vault>/<item>/<field>`) only, never values, so it can live in the repo.
- The UI's local runner listens on localhost only. When you press Run, it starts `op run --env-file=jobs/internal/<name>.env -- uv run jobs/internal/<name>.py [args]`.
- 1Password asks you to approve access. The values exist only as environment variables of that one process. `op run` also masks them in the output the UI shows.
- Internal jobs never run on Temporal workers, and no secret goes to Temporal, the partition registry or logs.
- Run history stays on your machine (a small SQLite file next to the UI). Sending a summary without secrets (job, person, result, time) to a shared audit table is an open question.
- Guardrails: one run per job at a time, a dry-run flag, a confirm step before the run, and destructive steps (like removing an old key) only when you turn them on.

**Example: Snowflake key-pair rotation**

Snowflake lets a user hold two public keys (`RSA_PUBLIC_KEY` and `RSA_PUBLIC_KEY_2`), so rotation needs no downtime.

1. Make a new encrypted RSA key pair, kept in memory only.
2. Set the new public key in the free slot, for example `ALTER USER svc_ingest SET RSA_PUBLIC_KEY_2 = '<new public key>'`. The old key keeps working.
3. Sign in with the new key and run `SELECT CURRENT_USER()`. If this fails, the job stops and nothing else changes.
4. Save the new private key to the service user's 1Password item.
5. Only when you turn it on, and once workers use the new key: `ALTER USER svc_ingest UNSET RSA_PUBLIC_KEY`.

Open points for this example:

- Which role runs it: the role that owns the service users, or SECURITYADMIN.
- How workers on Kubernetes get the new key from 1Password, for example 1Password Connect with External Secrets, or the platform team's current secret store.
- How often to rotate. The design shows 90 days as a placeholder.

## The local control app

The data UI is a separate FastAPI app that runs on each engineer's machine, talks to Temporal only through its API, and adds the controls Temporal's own UI lacks for data pipelines. A "Temporal UI" link in the top bar opens the standard Temporal UI, and most screens deep-link to the same run, schedule or task queue there.

**How it is built**

- **Temporal client:** the Temporal Python SDK over gRPC. Reset, batch actions, activity pause and reset, task queue stats, worker list and deployments need the raw `workflow_service` and `operator_service` calls, because the SDK's workflow handle covers only describe, history, query, signal, update, cancel and terminate.
- **Auth and config:** mTLS or JWT to the self-hosted cluster (API keys are a Temporal Cloud feature), with connection profiles in `temporal.toml`. Secrets come from 1Password and are never shown in the UI.
- **Feature check at start-up:** the app reads the server version and tries each newer feature once. Actions the server does not support are greyed out with the server setting they need, instead of failing when clicked.
- **State database:** read-only access to a job's state store (for example Postgres) for watermarks and run details. The app writes only its own tables: holds, deadlines, calendars, approvals and the activity log.
- **Every action carries who and why:** the user's name goes in the Temporal `identity` field and their reason in the activity log, because Temporal does not record operator actions such as activity pause in history.
- **Bulk actions are queued:** Temporal runs one batch operation per namespace at a time by default, so the app queues the next one and shows progress.

**Temporal features the UI exposes**

| Temporal feature | Where it shows in the UI | Server support (v1.32) |
| --- | --- | --- |
| Run search with filters and counts by status | Overview tiles, Runs, Jobs | GA |
| Reset to a point in history | Run: Re-run from failed step; Runs: bulk re-run | GA |
| Cancel, terminate | Run: Actions; Runs: bulk | GA |
| Signals, queries, updates | Run: Talk to run (forms built from the run's own handler list) | GA |
| Schedules: calendars, overlap policy, catch-up, pause with note, trigger now, backfill | Schedules, Backfills | GA |
| Batch operations by filter | Runs: Bulk action, with the filter and count shown first | GA, one at a time per namespace |
| Priority 1 to 5 | Backfills run at low priority; bump a run | GA |
| Task queue backlog and rate limits | Workers: Task queues, Limits | GA (rate limits need server 1.29 or later) |
| Worker versioning: ramp, make current, roll back | Workers: Versions | GA |
| Search attributes, memo, run summaries | Readable run names and filters by asset, partition, owner | GA |
| Activity pause, reset, change timeout | Run: step panel | Public preview (server 1.28 or later) |
| Worker list and health | Workers | Public preview |
| Fair sharing between teams | Settings, off until the server flag is set | GA, needs `matching.enableFairness` |
| Pause a whole run | Settings, off until the server flag is set; the UI pauses the step instead | Pre-release, needs `frontend.WorkflowPauseEnabled` |
| Archive of old runs | Settings, not set up | Experimental |

The app does not rebuild Temporal's event history viewer, namespace admin or Nexus setup; it links to the Temporal UI for those.

**Ideas taken from other schedulers**

Compared with Airflow, AutoSys, Control-M, Prefect, Dagster and Argo Workflows, these add the most value on top of Temporal, best first:

| Feature | Seen in | Where it shows |
| --- | --- | --- |
| Deadlines: finish by, start by, max run time, fresh within | Control-M, AutoSys, Airflow | Deadlines, with a predicted finish |
| Asset freshness and health | Dagster | Assets, Deadlines |
| Business and holiday calendars, next 30 days view | Control-M, AutoSys | Schedules |
| Hold, skip next run, resume, with a reason | AutoSys, Control-M | Schedules |
| Re-run from the failed step, step-level retry | Airflow, Control-M | Run detail |
| Bulk actions by filter, with the count shown first | Airflow, Prefect | Runs |
| Shared limits such as Snowflake load slots and API rate limits | Airflow pools, Prefect | Workers: Limits |
| Priority, with backfills behind scheduled loads | Control-M, Airflow | Backfills, Workers |
| Approval gates and a needs-your-answer list | Prefect, Argo | Overview |
| Readable run summaries | Prefect, Dagster | Runs |
| Predicted finish and the steps that set it | Control-M | Deadlines |
| Activity log of every action, with who and why | Control-M, AutoSys | Activity |
| Snowflake cost per pipeline and per run | Dagster+ | Jobs, Run detail |
| Deploy awareness: which version each run uses | Prefect, Dagster | Workers: Versions |
| File and table arrival triggers with a must-arrive-by alarm | AutoSys, Control-M | Automation, Deadlines |

Left out to keep the app simple: what-if forecasting, a job language or drag-and-drop editor, box jobs, a site standards engine, log archiving, branch deployments, column lineage (OpenMetadata covers it), compound trigger builders, step caching, a pod per step, AI anomaly detection and themes.

**Screens**

The design has 17 screens in four groups. Monitor: Overview, Runs, Run detail, Deadlines, Backfills. Data: Assets, Asset detail, Jobs, Checks. Operate: Schedules, Automation, Workers, Internal jobs, Internal job detail. Admin: Activity, Settings, Migration. See `design/README.md`.

**Build order**

1. Quick wins on GA features: hold and skip, bulk actions, re-run from the failed step, priority, run summaries, the activity log and calendars.
2. Data controls: deadlines and freshness, shared limits, approval gates and arrival triggers.
3. Insight: Snowflake cost, worker version rollout and predicted finish.
4. Preview features (activity pause, worker list) behind the start-up feature check, and whole-run pause only once Temporal marks it ready.

Research notes with sources: [Temporal capabilities](research/temporal-capabilities.md) and [orchestrator comparison](research/orchestrator-comparison.md).

## Phased migration plan

Migrate pipeline by pipeline, never big-bang: Dagster stays live as the fallback until each pipeline's Temporal output matches it.

```mermaid
flowchart TB
  P0["0 · Discover"] -->|inventory and pilot picked| P1["1 · Foundations"]
  P1 -->|hello pipeline runs end to end in prod| P2["2 · Pilot"]
  P2 -->|output matches Dagster, on-call can run it| P3["3 · Migrate in waves"]
  P3 -->|all 60 pipelines on Temporal| P4["4 · Decommission"]
```

**0 · Discover**

- Inventory every pipeline: source, schedule, partitions, volume, run time, owners, downstream users.
- List which Dagster features each one uses, so the templates cover them.
- Score each pipeline by risk (volume, business impact, CDC or not) and pick a low-risk, typical pilot.
- Already decided: self-hosted Temporal and OpenMetadata.

**1 · Foundations**

- Temporal Server from the official Helm chart on PostgreSQL, used for both persistence and visibility at first; add Elasticsearch only if workflow search gets slow. Namespaces per environment (dev, staging, prod); workers on Kubernetes with Worker Versioning.
- CI: unit tests, time-skipping workflow tests, replay tests.
- Asset layer v1: `@asset`, partition registry, OpenLineage emitter, check runner, backfill workflow, asset reconciler, dbt activity.
- Payload encryption codec, SDK metrics, tracing, Grafana boards and alerts.
- Gate: a hello pipeline runs end to end in prod, visible in all three UIs.
- Agree with the platform team, in writing, who owns the Temporal Helm release, its PostgreSQL, upgrades, backups and on-call.

**2 · Pilot**

- Port one pipeline using the patterns above; write to shadow tables.
- Run it beside Dagster on the same schedule and diff the output per partition.
- Do the failure drills from the testing section.
- Gate: output matches for an agreed number of runs, and on-call can operate it from the runbook.
- Ship data UI v1 (asset graph, asset detail, backfills) on the partition registry; until then, a Grafana partition grid is the stopgap.

**3 · Migrate in waves**

- Turn the pilot into a template (cookiecutter or base classes) for each source type.
- Group the 60 pipelines into waves by source type: simple batch APIs, then databases, then files, then CDC and dbt-heavy chains. Move upstream assets before the downstream assets that depend on them.
- Per pipeline: shadow-run, diff, switch writes to Temporal, pause the Dagster job (not delete), watch, then remove.
- Backfill history through the backfill workflow only where the shadow run found gaps.
- While a chain is split across the two engines, have Temporal report each completed asset back to Dagster through Dagster's external asset reporting, so Dagster's automation still triggers the downstream assets that have not moved yet.
- Group waves by semantic model: move all clean parents of a semantic model together, or keep the bridge until its last parent moves.

**4 · Decommission**

- Stop all Dagster schedules and sensors; keep the UI read-only for a while for history.
- Export or archive Dagster run history if audits need it, then remove the infrastructure.

## Testing strategy

Test the code at four levels and prove the data matches Dagster before any cutover.

1. **Activities:** plain Python functions, tested with the SDK's activity test environment and fake sources.
2. **Workflows:** the time-skipping test environment runs days of timers and retries in seconds; mock the activities.
3. **Replay:** in CI, replay recent production histories against the new code. A failure means the change would break running workflows.
4. **Integration:** `temporal server start-dev` plus containerised sources and MinIO in CI, running a real pipeline end to end.
5. **Data parity in the shadow run:** for each partition compare row counts, schema, null rates and a hash of key columns between the Dagster output and the Temporal output.
6. **Failure drills:** kill workers mid-activity, throttle a source, and break credentials. Confirm runs resume from the last heartbeat and alert correctly.

## Risks, skills, effort and cost

The biggest risks are building too much of the asset layer and teaching the team determinism; cost is predictable once you count actions per run.

**Risks and mitigations**

| Risk | Mitigation |
| --- | --- |
| Asset layer grows into a home-made Dagster | Build only the features answered "used" in the questions; buy the catalog |
| Non-deterministic workflow code breaks running workflows | Sandbox, replay tests in CI, Worker Versioning |
| Payload or history limits hit in production | Claim check from day one; continue-as-new; batched fan-out |
| Double writes during the shadow run | Temporal writes to shadow tables or a shadow bucket until cutover |
| Engineers lose the asset graph they use | OpenMetadata lineage and the partition board working before the first cutover |
| Asset reconciler triggers differently from Dagster's automation | Port only the conditions in use; compare trigger times during shadow runs |
| Self-hosted Temporal Server becomes a new critical system | Official Helm chart, PostgreSQL backups, server metrics in Grafana, no public exposure, upgrades rehearsed in staging |

**Skills the team needs**

- Temporal basics: workflows versus activities, determinism, versioning, retries and timeouts.
- Python asyncio: the Python SDK is async-first; blocking activities run in a thread pool.
- OpenLineage event model and the chosen catalog.
- Running Temporal Server: Helm, PostgreSQL schema upgrades with admin-tools, version upgrades and scaling.

**Effort shape** (relative, not estimates)

- Foundations (platform, asset layer, catalog, dashboards) are the largest fixed cost and happen once.
- The pilot costs the most per pipeline, because it settles the patterns.
- Later pipelines get cheaper once patterns become templates; the hard ones are CDC, the GB-sized sources, and dbt chains that rely on declarative automation.
- With 3 engineers: one owns the platform and asset layer (reconciler, dbt activity, OpenMetadata reporting), two convert pipelines; rotate after the pilot so all three know both sides.
- LLM-assisted conversion: the finished pilot pipeline is the template the LLM copies from. Replay tests and shadow-run data diffs decide whether a conversion is right, not code review alone.
- The data UI adds front-end work the team did not have with Dagster; keep v1 to the three mockup screens.
- Real numbers need the pipeline inventory from Discover: sources, sizes and dbt models per pipeline.

**Cost** (self-hosted)

- No licence fee; the cost is infrastructure plus the people who run it.
- Infrastructure: the four Temporal Server services (frontend, history, matching, internal worker), the Web UI, PostgreSQL, and later Elasticsearch if needed, all on your Kubernetes.
- Worker pods per task queue, sized by source; GB-sized pulls need memory and disk for staging before upload to S3.
- People: the platform team runs Kubernetes, but someone must still own Temporal upgrades, schema migrations, backups and on-call.
- Keep activity count and heartbeats reasonable; every event is a database write on your PostgreSQL.
- Snowflake: shadow runs double warehouse use for each pipeline while they last. Write shadow output to its own database on a small warehouse with auto-suspend, and compare against zero-copy clones.
- Watch dbt run counts per day during shadow runs; a batching window set too short makes eager semantic models run more often than under Dagster.
- For reference only: [Temporal Cloud](https://docs.temporal.io/cloud/pricing) bills about $50 per million actions at its first tier, but the company decision rules it out.

## Sources

Pages read for this plan:

- [Worker Versioning GA announcement (Temporal, Mar 2026)](https://temporal.io/blog/ga-worker-versioning-public-preview-upgrade-on-continue-as-new)
- [Task Queue Priority and Fairness GA (Temporal changelog, May 2026)](https://temporal.io/changelog/priority-fairness-generally-available.md)
- [Task Queue Priority and Fairness docs](https://docs.temporal.io/develop/task-queue-priority-fairness)
- [Workflow execution limits](https://docs.temporal.io/workflow-execution/limits)
- [Payload and gRPC size limits](https://docs.temporal.io/troubleshooting/blob-size-limit-error)
- [Schedules, Python SDK](https://docs.temporal.io/develop/python/workflows/schedules)
- [Activity operations: pause, reset, update options](https://docs.temporal.io/activity-operations)
- [Temporal Cloud pricing](https://docs.temporal.io/cloud/pricing)
- [OpenLineage Python client usage](https://openlineage.io/docs/client/python/usage)
- [Dagster backfills](https://docs.dagster.io/overview/partitions-backfill/backfill)
- [Dagster asset checks](https://dagster.io/docs/guides/test/asset-checks)
- [Dagster vs Temporal comparison (modern-datatools)](https://www.modern-datatools.com/compare/dagster-vs-temporal)
- [OpenMetadata: OpenLineage lineage ingestion](https://docs.open-metadata.org/v2.1.x/how-to-guides/data-lineage/openlineage)
- [OpenMetadata: dbt connector](https://docs.open-metadata.org/v2.1.x/connectors/database/dbt)
- [Temporal: deploying a self-hosted Temporal Service](https://docs.temporal.io/self-hosted-guide/deployment)
