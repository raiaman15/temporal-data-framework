# Status

Updated 23 Dec 2026: remaining work listed.

- Architecture: generic deployment reference (components, topologies, Kubernetes runtime, security) in `docs/architecture/deployment.md`; no open questions.
- Research: orchestrator landscape and Temporal capabilities in `docs/research/`; comparison site in `site/`.
- Design: **Dispatch Board** (warm paper, run strip per job, drawer detail), chosen 20 Dec from two skill-made explorations (`design/explorations/`). Tokens and rules: `ui/.interface-design/system.md`. The earlier Claude design canvas is in `design/archive/canvas/`.
- Coded UI: `ui/` runs the Dispatch Board screens (20 routes incl. Dagster parity) on generated sample data, light and dark, with paging, search, dialogs, empty/loading/error states and a phone layout (`ui/README.md`). Tests: `npm test` in `ui/`.
- Not started: Python framework (assets, jobs, workers), FastAPI control plane, CLI, integrations.

## Remaining work, in build order
Not started unless noted. Proposed order.

1. **Repo base**: Python packages (layout in `docs/architecture/deployment.md` section 5), CI (lint, types, tests, workflow replay), `CLAUDE.md`, licence file.
2. **Core slice**: `@asset`, `@job`, partitions, base classes, worker, secrets on the worker, state store with migrations (MySQL, Postgres), test harness. Done when one sample asset runs on a local Temporal and its state is recorded.
3. **Pipelines**: dlt ingestion, Snowflake, dbt (eager trigger after load), schedules, sensors, backfills, retries, deadlines, concurrency pools, checks, contracts, alerts.
4. **Control plane and CLI**: FastAPI service, OIDC login, roles, audit log, Temporal actions through the Python SDK; CLI on the same API.
5. **UI wiring**: replace sample data in `ui/` with the API. Small screen gaps first, not found in `ui/src` on 23 Dec: `tdf check` standards per job, fan-out counts on a run, per-job alert and auto-dbt switches. Bundle fonts if the app must work offline.
6. **Governance and operations**: retention with dry run, PII masking, tags, OpenLineage and OpenMetadata, OpenTelemetry, cost per job, post-deploy smoke tests.
7. **Local `utility` app**: internal jobs on `localhost:8080`, credential rotation first.
8. **Ship**: worker image, Helm chart, schedule reconciler, adopter docs, first release.
9. **Migration** (in the adopter's own repo, plan in `docs/migration-plan.md`): inventory, pilot beside Dagster, waves, Dagster off.

## Waiting on Aman
- Pilot pipeline, and target date for switching Dagster off.
- Open-source licence.
- Key rotation: Snowflake role, how workers get the new key, how often (90 days is a placeholder).
