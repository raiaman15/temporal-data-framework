# Orchestrator landscape: what our Temporal framework should borrow

Researched 2026-12-18. Extends [research/orchestrator-comparison.md](../research/orchestrator-comparison.md) (UI features of Airflow, AutoSys, Control-M, Prefect, Dagster, Argo) and [research/temporal-capabilities.md](../research/temporal-capabilities.md). This doc covers the wider tool list and **framework** features, not screens.

Effort: **S** = days, **M** = 1 to 3 weeks, **L** = more. Verdict: **Adopt** (core), **Adapt** (take the idea, simpler), **Skip**.

---

## 1. Stance in one picture

Temporal runs the work. The framework adds the data model. Postgres/MySQL, OpenMetadata and Snowflake each own one thing; we never duplicate them.

```mermaid
flowchart LR
  G["Git: Python job and asset code<br/>(single source of definitions)"] --> F
  subgraph F[Framework]
    SDK["SDK: Asset, Job, Check, Resource, Partition"]
    API["FastAPI control plane + UI + CLI"]
  end
  F -->|"Temporal SDK only"| T["Temporal<br/>execution, retries, schedules, history"]
  F --> P["Postgres or MySQL<br/>assets, partitions, checks, audit, cost, approvals"]
  F -->|"OpenLineage + REST"| O["OpenMetadata<br/>catalog, lineage view, glossary, PII tags"]
  T --> W[Workers] --> S["Snowflake<br/>data, masking and tag policies, query cost"]
```

| System | Owns | Framework role |
|---|---|---|
| Temporal | Durable execution, history, schedules, retries, versioning | Wraps it; never reads its DB |
| Postgres/MySQL | Framework state: asset registry, partition status, check results, audit log, cost, approvals | Writes and reads directly |
| OpenMetadata | Catalog, lineage graph, glossary, classification, human-curated docs | Pushes lineage, tags, owners, test results; reads glossary and curated tags |
| Snowflake | Data, enforcement (masking, row access, tag policies), query history | Sets `QUERY_TAG`, applies policies from code, reads cost |

Rule: **definitions flow one way** (git → Snowflake and OpenMetadata). Only human-curated fields (descriptions, glossary) flow back.

---

## 2. Landscape: best idea per tool, and how it maps to Temporal

| Tool | Model | Best idea to borrow | On Temporal | Effort | Verdict |
|---|---|---|---|---|---|
| **Dagster** | Assets in Python | Software-defined assets, partitions, asset checks, freshness, automation conditions, resources | Asset decorator generates workflows; partition registry in Postgres; reconciler workflow | L | **Adopt** (core model) |
| **Airflow 3** (+ Astro, MWAA, Composer) | Python DAGs | Asset-aware scheduling, Deadline Alerts, HITL operators, pools, DAG versioning | Deadlines = timer + alert activity; pools = semaphore workflow; versioning = Worker Versioning | M | **Adapt** (skip provider hooks, use dlt and plain SDKs) |
| Managed Airflow (Astro, MWAA, Composer) | Hosted Airflow | One-command deploy, env promotion (dev → prod), CI checks on deploy | `tdf deploy` + Worker Versioning ramp | S | **Adapt** |
| **Kestra 2.0** | YAML flows | Namespace hierarchy where config, secrets and policies cascade; triggers on other flows' outcomes; TTL asset write locks; Postgres as queue | Namespace tree in framework config; outcome trigger = signal-with-start; lock = workflow-ID mutex | S/M | **Adapt** (no YAML DSL) |
| **Windmill** | Scripts → flows | Run forms auto-generated from typed parameters; typed "resource types" for connections; approval steps with forms | Pydantic params → UI form; approval = Update + inbox | S | **Adopt** (fits internal jobs) |
| **Luigi** | Target-based tasks | `complete()` = output already exists → skip | Pre-check activity before materialize | S | **Adopt** |
| **Argo Workflows** | Containers on K8s | Exit handlers (always-run on success/fail), mutexes, retry strategies, GitOps | `on_success` / `on_failure` / `finally` hooks in base class | S | **Adapt** (skip pod per step) |
| **Flyte 2** | Typed Python tasks | Typed inputs/outputs checked at registration; opt-in cache with explicit cache version; immutable versioned registrations | Pydantic IO types; cache key in Postgres; Worker Versioning | M | **Adapt** |
| **Temporal** | Durable execution | Signals, updates, reset, schedules, priority/fairness, batch ops, Worker Versioning | Base layer | n/a | **Adopt** |
| **Orchestra** | Control plane over other tools | External systems (dbt, Snowflake, SaaS) as first-class, async-polled tasks with unified alerts and lineage | Async activity completion and polling activities | S | **Adopt** |
| **AWS Step Functions** | State machines | Distributed Map (big fan-out with batch size and tolerated-failure %), redrive from failure, callback tokens | Child workflows with caps; Reset; async activity completion | S | **Adopt** (patterns) |
| **Azure / Fabric Data Factory** | Low-code pipelines | **Metadata-driven ingestion**: one generic pipeline driven by a control table of sources | Control table in Postgres → generic dlt job per source | M | **Adopt** (big win for ~60 pipelines) |
| **Databricks Lakeflow Jobs** | Lakehouse jobs | Table-update and file-arrival triggers, `run_if` conditions, for-each task, repair run | Sensor workflows check a Snowflake stream (`SYSTEM$STREAM_HAS_DATA`) or a watermark column, not `LAST_ALTERED` (DDL and no-op DML also move it); stage listing for files; run-if in base class | M | **Adopt** |
| **Snowflake Tasks** | In-warehouse SQL | Triggered tasks (`SYSTEM$STREAM_HAS_DATA`), finalizer task, serverless sizing | Pure-SQL steps may stay in Snowflake (Tasks/Dynamic Tables) and be **observed** as assets; "skip if no new data" guard | S | **Adapt** (complement, don't replace) |
| **dbt platform** (dbt State, ex-SAO) | dbt jobs | Skip unchanged models, rebuild only on new source data, `lag_tolerance`/`build_after` | dbt Core: `state:modified+`, `source_status:fresher+`, deferred state from S3 | M | **Adapt** (no dbt platform lock-in) |
| **Meltano** | Singer EL + CLI | Plugin lockfiles, per-env config, state bookmarks | Already covered by dlt (state, schema contracts) | n/a | **Skip** |
| **Nextflow** | Scientific pipelines | `-resume` by content hash; auto run report (timeline, trace, resources) | Reset; run report from history + OTel | S | **Adapt** (report only) |
| **Kafka / Confluent** | Streaming | Schema Registry compatibility rules; event triggers | Kafka sensor → signal-with-start; contracts borrow compatibility modes | S | **Adapt** (triggers only; no stream processing) |
| **Informatica, StreamSets, Nexla, Dataiku** | Enterprise suites | StreamSets data-drift handling; Nexla "data products" with contracts; Dataiku metrics and scenarios | Schema-change policy + contracts + checks | M | **Adapt** (ideas only) |

---

## 3. Feature plan (framework features, grouped)

Legend: **T** = Temporal primitive, **B** = we build, **X** = external system does it.

### A. Definition model (Adopt Dagster + Flyte + Windmill)
- `@asset`, `@job` (data and ops jobs), `@check`, `Resource`, `PartitionsDef` on one set of base classes. **B**
- Typed config and IO with pydantic, validated at registration, not at run time. **B**
- Resources are typed connections (Snowflake, API, S3) resolved on the worker; secrets via a pluggable resolver (1Password, env, Vault). **B**
- Metadata-driven ingestion: a source control table → one generic dlt job class. **B**
- Scaffolding: `tdf new job --template dlt-rest|dlt-sql|dbt|ops`. **B**

### B. Triggers and automation
- Schedules with time zone, jitter, overlap policy, pause with note, business calendars. **T** (+ calendar UI **B**)
- Sensors: file arrival, Snowflake table update, Kafka/webhook event, other job's outcome. **B** on signal-with-start **T**
- Asset automation: `eager`, `on_cron`, `freshness_missed`; skip-if-fresh and skip-if-unchanged (Luigi, dbt State). **B**
- Manual runs with auto-generated typed forms. **B**

### C. Execution control
- Retry policy, timeouts, heartbeats: required, with safe defaults. **T**
- Deadlines and SLAs (late start, must finish by, max runtime) → alert. **B** on timers **T**
- Concurrency pools (Snowflake warehouse slots, API rate limits) and asset write locks. **B** (+ task-queue limits **T**)
- Priority classes; backfills low by default. **T**
- Fan-out map with batch size and tolerated-failure % (Step Functions). **B** on child workflows **T**
- Hooks: `on_success`, `on_failure`, `finally` (Argo exit handler, Snowflake finalizer); `run_if` (Lakeflow). **B**
- Approvals and inputs with a "Needs action" inbox. **B** on Update **T**
- Hold, skip next, resume with reason; re-run from failure; bulk actions. **T**

### D. Data state
- Partitions (time, static, dynamic) and a partition status registry. **B** (Postgres)
- Backfills: missing/failed partitions only, capped parallelism, low priority. **B** + Schedule backfill **T**
- Incremental state via dlt (stored in destination); idempotent writes: staging + swap or `MERGE` keyed on partition. **X** (dlt) + **B** (enforced)
- Deterministic workflow IDs (`asset:partition`) so a partition never runs twice at once. **T**
- Opt-in cache with explicit cache version for expensive pure steps (Flyte). **B**

### E. Quality and contracts
- Checks: blocking (fail before publish) or warn; results to Postgres and OpenMetadata. **B**
- Data contracts in ODCS (Open Data Contract Standard) YAML, next to the asset. **B**
- Schema-change policy per asset: `evolve`, `freeze`, `discard_row`, `discard_value` (dlt schema contracts), with alert on drift. **X** (dlt) + **B**
- Freshness and volume checks; volume anomaly by simple p10/p90 band, no ML. **B**
- dbt tests ingested as checks. **B**

### F. Governance
- PII: declare in code; detect with OpenMetadata auto-classification and Snowflake `SYSTEM$CLASSIFY`; diff declared vs detected. **X** + **B**
- Masking: apply Snowflake masking and tag policies from code tags. **X** (enforce) + **B** (apply)
- Tags, owner, tier, domain synced to OpenMetadata. **B**
- Retention policies per asset with dry run (row counts to delete) before execute. **B**
- Global audit log of operator actions (who, what, why). **B** (Postgres) + per-run identity **T**

### G. Lineage and catalog
- OpenLineage events (START, COMPLETE, FAIL) per asset run → OpenMetadata. **B**
- Column lineage from dbt and Snowflake query history via OpenMetadata connectors. **X**
- Pipelines registered as OpenMetadata entities on deploy. **B**

### H. Observability and cost
- OpenTelemetry traces, metrics, logs (Temporal SDK interceptors). **T** + **B**
- `QUERY_TAG` = run ID on every Snowflake session → cost per run, job, asset from `QUERY_HISTORY`. **B**
- Auto run report: timeline, rows, bytes, credits, checks (Nextflow). **B**
- Alert routing: Slack, PagerDuty, Jira by owner and severity. **B**

### I. Dev experience and release
- Local dev mode: `temporal server start-dev` + `tdf dev`. **T** + **B**
- Test harness: time-skipping test env, fake resources, workflow replay tests in CI. **T** + **B**
- `tdf check` in CI: enforces section 4. **B**
- Deploy with Worker Versioning (pinned, ramp, drain) + post-deploy smoke tests. **T** + **B**

---

## 4. Standards the framework enforces (fail `tdf check` or registration)

| Standard | Why |
|---|---|
| Every asset has owner, description, tier, freshness/SLA, PII flag, retention, contract | Governance by default |
| Idempotent write path (staging + swap or `MERGE`) | Safe retries, re-runs, backfills |
| Deterministic workflow IDs per asset partition | No duplicate runs |
| No I/O, files or secrets at import; secrets resolved on worker only | Temporal determinism; secrets kept out of history |
| Only references (URIs, IDs) in payloads; payload size limit | Data never passes through Temporal |
| Explicit timeouts, retry policy and heartbeats on long activities | No hung or endless runs |
| Naming rules for jobs, assets, task queues; `QUERY_TAG` auto-set | Consistency, cost tracing |
| Unit test + workflow replay test per job | Safe code changes |
| Breaking workflow changes ship as a new worker version | Running workflows stay correct |

---

## 5. Light and not locked in

- **Only hard dependency: Temporal** (MIT, self-hosted). Everything else sits behind a small adapter interface: warehouse (Snowflake first), catalog (OpenMetadata first), DB (Postgres or MySQL via SQLAlchemy), secrets, alerts.
- **Open standards** at every edge: OpenLineage, OpenTelemetry, ODCS, dbt, dlt, SQL, cron.
- **Python is the only DSL.** No YAML flow language, no UI-authored pipelines, no custom condition language (conditions are Python predicates).
- **Push down, don't pull in**: pure SQL can stay in Snowflake Tasks or Dynamic Tables and be observed as assets.
- **Sensible defaults**: a new job is about 20 lines; every standard above is on by default.

---

## 6. Skip (and why)

- Streaming execution (Kafka, Confluent): use a stream tool; we only trigger on events.
- Pod per step and artifact repo (Argo, Flyte): workers already run on Kubernetes.
- Connector catalogs (Meltano, Informatica, StreamSets, Nexla): dlt covers ingestion.
- Managed-only features (dbt platform dbt State, Dagster+ Insights, Astro Observe): rebuild the useful part on open tools above.
- ML anomaly detection, what-if forecasting, drag-and-drop editors: see the skip list in [research/orchestrator-comparison.md §3](../research/orchestrator-comparison.md#3-explicitly-not-worth-adding-keep-the-ui-lean).

---

## 7. Suggested order

| Phase | Scope |
|---|---|
| 1. Core | Base classes (A), schedules, retries, deadlines, idempotent writes, partitions, backfills, checks, dlt + metadata-driven ingestion, dbt, OpenLineage → OpenMetadata, audit log, alerts, `tdf check`, test harness |
| 2. Automation | Sensors (file, table, event, job outcome), asset automation with skip-if-fresh/unchanged, pools and locks, approvals inbox, contracts and schema-change policy, cost per run |
| 3. Governance | PII declare vs detect, masking from code, retention with dry run, volume anomaly, run reports, smoke tests |

Open items for a decision (not yet in `docs/decisions.md`): Postgres vs MySQL for the framework DB (Postgres recommended: JSONB, advisory locks, used by Temporal and OpenMetadata); whether pure-SQL steps stay in Snowflake Tasks.

---

## Sources

- Kestra 2.0 release (8 Sep 2026): https://kestra.io/blogs/release-2-0
- Windmill approval steps: https://www.windmill.dev/docs/flows/flow_approval
- Flyte 2.0: https://www.union.ai/flyte/2-0-announcement
- Lakeflow Jobs triggers: https://docs.databricks.com/aws/en/jobs/triggers.md , table update triggers: https://www.databricks.com/blog/announcing-table-update-triggers-lakeflow-jobs
- Snowflake triggered tasks: https://docs.snowflake.com/en/user-guide/tasks-triggered , task graphs and finalizer: https://docs.snowflake.com/en/user-guide/tasks-graphs
- dbt State (ex state-aware orchestration): https://docs.getdbt.com/docs/deploy/state-aware-about , migration: https://docs.getdbt.com/docs/deploy/dbt-state-migration
- Tool list from the request: https://www.getorchestra.io/guides/comprehensive-data-orchestration-tools-list
- Airflow, Dagster, Prefect, Argo, AutoSys, Control-M and Temporal sources: see the two research docs linked at the top.
- Not re-checked in a primary source this time (general product knowledge): Step Functions Distributed Map and redrive, ADF metadata-driven copy, Nextflow resume and reports, StreamSets drift handling, Nexla data products, OpenMetadata auto-classification, Snowflake `SYSTEM$CLASSIFY`, dlt schema contracts, ODCS.
