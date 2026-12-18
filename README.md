# Temporal data framework

A framework that makes Temporal good at data pipelines.

Goal: keep what Dagster does well (assets, partitions, backfills, checks, lineage, a data UI) and add what Temporal does well (durable execution, retries, signals, versioning, scale).

## Why

- Temporal runs code reliably, but it knows nothing about data assets.
- Dagster knows data assets, but we are moving off it.
- This framework adds the data layer on top of Temporal.

## What it gives you

| Dagster feature | How the framework covers it on Temporal |
|---|---|
| Assets and asset graph | Asset SDK in every worker; graph built from code and dbt `manifest.json` |
| Partitions and backfills | Partition registry plus a backfill workflow with priority and fairness |
| Asset checks (blocking) | Check activities that stop downstream runs on failure |
| Sensors and schedules | Temporal Schedules and signal-with-start |
| Eager automation for dbt | `AssetReconciler` workflow: debounce, wait on running parents, deterministic IDs |
| dbt integration | `DbtBuild` activity, `query_tag` set to the workflow ID, artifacts to S3 |
| Lineage and catalog | OpenLineage events to OpenMetadata |
| Jobs | Data jobs (asset selections) and operations jobs (no assets, e.g. credential rotation) as Temporal workflows |
| (new) Internal jobs | Python files run only on your machine from the local data UI, with credentials from 1Password via `op run` |
| UI | Temporal Web UI for runs, plus a small data UI for assets, partitions and backfills |

## Flow

```mermaid
flowchart LR
  Code["Pipeline code<br/>assets, checks, partitions"] --> SDK[Asset SDK]
  SDK --> TW[Temporal workers]
  TW --> T[Temporal Service]
  TW --> SF[(Snowflake / S3)]
  TW --> OL[OpenLineage to OpenMetadata]
  TW --> REG[(Partition registry)]
  REG --> UI[Data UI]
  T --> UI
```

## Repository layout

- `docs/migration-plan.md`: the Dagster to Temporal migration plan (first user of the framework)
- `docs/findings/orchestrator-landscape.md`: what to borrow from 20 orchestrators, the framework feature plan and the standards it enforces
- `design/canvas/`: current UI design from Claude design (17 screens, each with a mobile version, plus a Temporal UI link; one simple layout on every screen, navy and magenta colours, details in side panels, own logo); the earlier Dagster-style design is in `design/archive/`
- `design/mockup/`: first UI sketch from Claude design (3 screens), kept for reference
- `ui/`: first coded prototype (Tailwind + plain JavaScript). It will be rebuilt on TailAdmin's free version (MIT) to match `design/canvas/`

## Links

- Plan, live version: [Dagster to Temporal migration plan](https://claude.ai/artifact/YDc6RWDvL6ATRsVD2KLQLB)
- UI design, live version: [Temporal data framework UI mockup](https://claude.ai/artifact/HvMo74QQk8GpukmP74mYK3) (current design)
- First coded prototype: [Temporal data framework UI prototype](https://claude.ai/artifact/9ebh1xuZvpA1hJGu6rWksW) (to be replaced)

## Status

Planning and design. The current UI design is in `design/canvas/`; next is rebuilding `ui/` on TailAdmin free (MIT) to match it. No framework code yet.

## Orchestrator comparison site

`site/index.html` compares 23 orchestration tools and tool families, with 51 data and ingestion features in a matrix of 11 tools, and shows how each lands on Temporal. Open the file in any browser, or the live copy: [Orchestrator comparison](https://claude.ai/artifact/MteG7pxWQkb8wSTkGA1wDB). Notes: [docs/findings/orchestrator-site.md](docs/findings/orchestrator-site.md).
