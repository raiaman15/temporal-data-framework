# Deployment architecture

Generic reference for running this framework (and plain Temporal workloads) in a company or on your own. No vendor or team specifics. Status: draft v2. Decisions of 21 Dec applied; open questions at the end.

## 1. What runs where

Four layers. Each has one owner.

```mermaid
flowchart LR
  subgraph P[Platform layer: shared, run once]
    TS["Temporal server<br/>frontend, history, matching, internal worker"]
    DB[("Persistence<br/>SQL + visibility/search")]
    AR[("Archive storage<br/>optional")]
    TUI[Temporal Web UI]
    TS --> DB
    TS --> AR
  end
  subgraph A[Application layer: per team or project]
    W["Workers<br/>run your code"]
    CP["Control plane<br/>FastAPI + web UI, one per team"]
    SCH["Schedule reconciler<br/>job after deploy"]
  end
  subgraph D[Data layer: yours]
    SRC[Sources: APIs, DBs, files]
    WH[Warehouse / lake]
    OPS[("State store<br/>partitions, run history, audit")]
  end
  subgraph S[Support layer]
    SEC[Secret manager]
    IDP[Identity provider]
    OBS[Metrics, logs, traces]
  end
  W -- gRPC --> TS
  CP -- "gRPC (Temporal SDK only)" --> TS
  SCH -- gRPC --> TS
  W --> SRC
  W --> WH
  W --> OPS
  CP --> OPS
  CP -. deep links .-> TUI
  W --> SEC
  CP --> IDP
  W --> OBS
```

| Component | Role | Owner |
|---|---|---|
| Temporal server | Stores workflow state and event history. Hands tasks to workers via task queues. **Never runs your code.** | Platform |
| Persistence (SQL + visibility) | Workflow state, search index. Postgres or MySQL. | Platform |
| Archive (optional) | Long-term workflow history after retention expires. | Platform |
| Temporal Web UI | Workflow-level view. No data concepts (assets, partitions). | Platform |
| Workers | Long-running processes. Poll a task queue, run workflows and activities. | App |
| Control plane | FastAPI service, web UI, CLI. Data-aware layer over Temporal. One per team. | App |
| Local utility | Separate FastAPI app on the engineer's machine (`localhost:8080`). Runs internal jobs. | Engineer |
| Schedule reconciler | Syncs registry definitions to Temporal Schedules. Idempotent. | App |
| State store | Framework tables in one SQL database, MySQL 8 or Postgres (section 5a). | App |
| Secrets, identity, observability | Secret manager, OIDC provider, OpenTelemetry/Prometheus. | Platform or App |

Rule: the server only stores state and hands out tasks. Everything that touches data or secrets runs in the app layer.

## 2. Temporal vs a data orchestrator

Temporal is a durable execution engine. It does not know what an asset or partition is. The framework adds those on top.

| Concept | Data orchestrator (e.g. Dagster, Airflow) | Plain Temporal | This framework |
|---|---|---|---|
| Control plane | Webserver + daemon + DB | Temporal server + DB | Temporal server + control plane |
| UI | Data-aware | Workflow-level only | Data-aware UI, links to Temporal UI |
| Where code runs | Pod or process per run | Long-running worker polls queue | Same as Temporal |
| Schedules | Built in | Temporal Schedules (server-side, created by code) | Registry reconciled to Schedules |
| Sensors, automation | Built in | Your code | Built in (signals + reconciler workflow) |
| Partitions, backfills | Built in | Your code | Built in (state store + backfill workflow) |
| Lineage, freshness, catalog | Built in | Your code | Built in (OpenLineage, catalog integrations) |
| Retries, timeouts, crash recovery | Basic per-op | Very strong, workflows survive worker crashes | Inherited |

## 3. Topologies

**The framework assumes Temporal already exists.** It ships no charts or compose files for the Temporal server. Any of the topologies below works; the framework only needs an address, a namespace and credentials. Isolation inside a server is by **Temporal namespace**.

| Topology | Description | When |
|---|---|---|
| A. Shared cluster, namespace per team and env | One cluster per environment (or per region). Each team gets its own namespace. Authorizer blocks cross-namespace access. | Default for companies with a platform team |
| B. Dedicated cluster per app | Your own server and DB. | No platform team, strict isolation, or very high volume |
| C. Managed service | Hosted Temporal. You run only workers and control plane. | Least ops, accepts external dependency |
| D. Local dev | `temporal server start-dev` (Temporal CLI) + local control plane. | Development and demos |

```mermaid
flowchart TB
  subgraph C["Cluster (one per env or region)"]
    N1[namespace: team-a]
    N2[namespace: team-b]
    N3[namespace: team-c]
  end
  A1[team-a workers + control plane] --> N1
  A2[team-b workers + control plane] --> N2
  A3[team-c workers] --> N3
  AZ{{"Authorizer: team-a identity cannot touch team-b"}} -.-> C
```

Environment mapping is per adopter. Common choices:

| App env | Temporal env | Note |
|---|---|---|
| dev | non-prod | Shares the non-prod cluster. Use a separate namespace (e.g. `<app>-dev`) |
| qa / staging | non-prod / staging | |
| prod | prod | Never shared with non-prod |

Two kinds of "namespace". Do not mix them:
- **Temporal namespace**: isolated area inside a Temporal server. Holds only your workflows.
- **Kubernetes namespace**: where your pods run.

Naming: Temporal `<app>[-env]`, Kubernetes `<app>-<env>`.

A high-volume variant (Temporal server inside each tenant cluster) exists. Needs its own architecture review. Out of scope for v1.

## 4. Why you still need your own app

A shared server stores state. It does not run anything. Same as a shared warehouse: you still own your transform repo and jobs.

The app layer must:
- **Run code.** Ingestion tools (dlt), dbt and Python logic run in your worker image with your pinned versions.
- **Hold secrets.** Source tokens, warehouse credentials, state access. Resolved on the worker, kept out of workflow history.
- **Reach sources.** Network paths from worker pods to APIs and databases.
- **Scale compute.** Worker pool size, CPU, memory.
- **Know your data.** Partitions, backfills, freshness, console.

Platform gives: durable to-do list (task queues) and record of every run (event history).

## 5. Reference app layout

What an adopting project looks like. The framework ships as packages; the project holds definitions and deploy config.

```
my-pipelines/                  one repo, one deployable
├─ shared/                     source registry, partition definitions, input/output types
├─ workflows/                  ingest workflow, backfill workflow, dbt coordinator
├─ activities/                 run_ingest (dlt, subprocess), run_dbt, write status, alerts
├─ worker/                     worker entrypoint: one image, started as small/medium/large pools
├─ schedules/                  reconciler: registry -> Temporal Schedules (post-deploy job)
├─ console/                    control plane (framework package, configured here)
│  ├─ api/                     FastAPI: login, read models, fixed action list, audit
│  └─ ui/                      web UI, built into the API image
├─ cli/                        launch / backfill for on-call
├─ sql/ or dbt/                state-store tables: partition_status, run_history, freshness, audit
├─ charts/                     Helm chart(s)
└─ ci/                         build and scan images, per-env values
```

Framework side (target packages, names provisional):

| Package | Content |
|---|---|
| core | assets, jobs, partitions, base classes, checks |
| worker | worker bootstrap, interceptors (lineage, audit, metrics), pools |
| control-plane | FastAPI service, state-store access, Temporal SDK client |
| ui | web UI of the control plane |
| utility | local FastAPI app (`localhost:8080`) for internal jobs; its screens start as the reference UI in this repo |
| cli | command line |
| integrations | dlt, dbt, Snowflake, OpenMetadata, alerting, each a plug-in |

## 5a. State store: one database, MySQL or Postgres

One SQL database per team. The framework creates its own objects in it:
- **MySQL 8**: tables with a fixed prefix (e.g. `tdf_`), in the database you point it at. In MySQL a schema and a database are the same thing.
- **Postgres**: a schema (e.g. `tdf`) holding the same tables.

```mermaid
flowchart LR
  CODE["Framework code<br/>repositories / queries"] --> SA["SQLAlchemy 2.x<br/>Core + typed models"]
  SA --> MY[(MySQL 8<br/>prefixed tables)]
  SA --> PG[(Postgres<br/>own schema)]
  AL["Alembic migrations<br/>one set, run per dialect"] --> MY
  AL --> PG
```

How it stays database-agnostic:
- **SQLAlchemy 2.x** (Core plus typed ORM models) for all access. One URL setting picks the database: `mysql+pymysql://...` or `postgresql+psycopg://...`.
- **Alembic** for migrations. One migration history serves both.
- **One small adapter module** for the few spots where dialects differ. Nothing else may use raw SQL.
- **CI runs the state-store tests on both MySQL and Postgres.**

Is being agnostic a problem? Mostly no, if a few rules hold:

| Difference | Rule |
|---|---|
| Upsert syntax differs (`ON DUPLICATE KEY` vs `ON CONFLICT`) | One `upsert()` helper in the adapter, both dialects covered |
| JSON: MySQL `JSON`, Postgres `JSONB` | Use the generic JSON type; no JSON-path queries in hot paths |
| MySQL `DATETIME` has no time zone | Store UTC everywhere; convert in the API |
| MySQL DDL is not transactional | Keep each migration small and re-runnable |
| MySQL index key length limit | Keep indexed text columns short (e.g. `VARCHAR(255)`) |
| Postgres-only features (partial indexes, arrays, `LISTEN/NOTIFY`) | Not used |

Not stored here: Temporal's own database. The framework never reads it (SDK only).

## 6. Kubernetes runtime

```mermaid
flowchart LR
  U[Engineer] -- "port-forward / VPN" --> CON
  subgraph NS["Kubernetes namespace: app-env"]
    CON["control plane<br/>internal Service only"]
    WS["worker-small"]
    WM["worker-medium"]
    WL["worker-large"]
    HJ["heavy-job pods<br/>started by an activity"]
    REC["schedule reconciler<br/>Job after deploy"]
    ES["External Secrets"]
  end
  CON -- "read+write identity" --> T[(Temporal)]
  WS & WM & WL -- "worker+write identity" --> T
  REC -- "write identity" --> T
  WL --> HJ
  ES --> NS
  SM[Secret manager] --> ES
```

| Component | Kind | Purpose | Temporal identity |
|---|---|---|---|
| worker-small / medium / large | Deployments (optional autoscaling on queue depth, e.g. KEDA) | Poll task queues, run ingestion and dbt | scopes `worker` + `write` |
| heavy-job pods | Kubernetes Jobs started by an activity | Isolation, large memory, only for the heaviest sources | none (started by a worker) |
| schedule reconciler | Job after each deploy | Keep Temporal Schedules in sync with the registry | `write` |
| control plane | Deployment + internal-only Service, same namespace as workers | UI + API. No inbound ingress; reach by port-forward or VPN | own identity, `read` + `write` |
| Secrets | External Secrets operator | Temporal mTLS material, warehouse and source credentials, OAuth client | n/a |
| Network rules | NetworkPolicies | Workers: outbound to Temporal, warehouse, sources. Control plane: no inbound except via the access path | n/a |
| Service accounts + identities | per-component | Separate tokens for workers and control plane | n/a |

Notes:
- Worker pools differ only by size and task queue. One image.
- Control plane shares the Kubernetes namespace with workers: one chart, one secret set, one deploy unit.
- The local utility is not deployed. It runs on the engineer's machine (section 9).
- Task queue names include env and pool: `<app>-<env>-<pool>`.

## 7. One-time setup outside the repo

| Step | Where |
|---|---|
| Register the Temporal namespace. Set retention. Add UI admins. | Platform (Temporal ops) |
| Register custom search attributes (e.g. `asset`, `partition_key`, `backfill_id`, `triggered_by`) | Namespace admin call |
| Create the state-store database and a user for it (framework migrations create tables / schema) | Database admin |
| Create warehouse roles for workers | Warehouse admin |
| Create an OIDC client for control plane login. Grant access groups. | Identity admin |
| Create secret values in the secret manager | Secret owner |
| Optional: enable archival on the namespace (URI is fixed at creation) | Platform |

Not yours: Temporal server, its database and archive, Temporal Web UI.

## 8. Security

- **Server auth.** mTLS between workers/control plane and Temporal. Without an authorizer configured Temporal allows everything, so require one outside local dev.
- **Claims.** Permissions are per namespace: `read`, `write`, `worker`, `admin`. Give workers `worker`+`write`; give the control plane `read`+`write`; no component needs `admin`.
- **Human access.** The control plane authenticates people via OIDC, enforces an allowlist, offers a fixed action list (no arbitrary RPC) and writes every action to the audit log.
- **Secrets.** Resolved on the worker at run time. Never at import time. Never in workflow inputs, results or history.
- **Payloads.** Data never travels through Temporal. Activities hand back URIs. Large payloads go to object storage. Encrypted payloads need a codec server shared by the UI and control plane.
- **Retention.** Default namespace retention is short (72h on many installs). Control plane keeps its own run history in the state store so history survives.

## 9. Deployment modes of the framework itself

| Mode | Temporal | Control plane | Workers | Secrets |
|---|---|---|---|---|
| Local dev | `start-dev` | local process | local process | env or local file |
| Local utility (internal jobs) | not needed for local-only jobs | separate FastAPI app, `localhost:8080` | local Python file on the engineer's machine | local secret manager (e.g. 1Password CLI) |
| Single team | shared or managed | one deployment | pools per size | external secrets |
| Multi team | shared cluster, namespace per team | one per team | per team | per team |

One control plane per team (decided 21 Dec). No multi-tenant control plane.

## 10. Failure and scaling notes

- Worker crash: workflow resumes on another worker. Activities need heartbeats and idempotent writes.
- Temporal outage: running activities finish, new tasks wait. Control plane read views fall back to the state store.
- Backlog: scale workers on task queue backlog and schedule-to-start latency, not CPU.
- Deploys: pin workflow code with versioning (Worker Versioning or patching) so in-flight runs survive releases.

## Open questions
1. Login to the control plane and local utility: which mode(s) to support first (see thread discussion; generic OIDC proposed).
2. Does the local utility ever talk to Temporal, or only run local jobs?
