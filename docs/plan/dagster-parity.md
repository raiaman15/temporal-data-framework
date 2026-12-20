# Dagster parity: what the UI still needs

Source: `docs/findings/ui-vs-feature-matrix.md` (PR 7) and the Dagster inventory. Names follow what Dagster, Airflow, Prefect and Control-M users already call things. Look: Dispatch Board (`ui/.interface-design/system.md`).

## Naming map

| Our name | Also called | Gap it closes |
|---|---|---|
| Automation > Schedules | Airflow schedules, Control-M run cycles | rows 11, 12 (70 schedules) |
| Automation > Sensors | Dagster sensors, Airflow triggers | rows 9, 13, 14 (2 sensors today) |
| Automation > Calendars | Control-M / AutoSys calendars | row 12 business days, holidays |
| Lineage | Dagster asset graph, DataHub lineage | rows 35 to 37 |
| Sources | Fivetran / Airbyte connections, dlt sources | rows 4, 7 |
| Partitions, Materializations (Asset page) | Dagster partitions, asset events | row 2, asset history |
| Run with config | Airflow "Trigger with config", Dagster Launchpad | rows 15, 20, 49 |
| Runtime limits | Airflow SLA / execution timeout, Control-M max run time | rows 16, 22 |
| Approvals | Control-M manual confirmation | row 26 |
| Dead-letter queue | standard messaging term | Observe parked records |
| Runs > Timeline | Airflow / Control-M Gantt | row 46 |
| Forecast, Critical path (Run page) | Control-M forecast | rows 23, 24 |
| Integrations (Settings) | | rows 37, 44, 45: OpenLineage, OpenTelemetry, dbt, alert routing |

Not planned: users, roles, API tokens (single-user tool).

## Phases

| Phase | Screens | Why first |
|---|---|---|
| 1 | Automation, Run with config, Runtime limits | Biggest daily gap; carries gaps 1 to 3 already approved |
| 2 | Lineage (global), Partitions + Materializations, Sources | Core asset-first features |
| 3 | Approvals, Dead-letter queue, Runs timeline | Operator tools |
| 4 | Forecast, Critical path, Cache, Cost, Run archive, Integrations | Smaller additions |

## Screen sketches

**Automation** (Data group, next to Jobs). Tabs Schedules, Sensors, Calendars. One ledger row per schedule: status, name, job, cron in words, next tick, last tick result. Drawer: cron, calendar, timezone, tick history strip (last 24 ticks, same idea as the run strip), "Why did it not run?" line, Pause / Run tick now.
Sensors add cursor and last-evaluated time. Calendars list business-day sets and which schedules use them.

**Lineage**. One graph, three columns (RAW, CLEAN, SEMANTIC), search box, group-by schema, click a node to open its asset. Column level shows as a drawer list.

**Run with config**. Replaces the bare Run now: fields come from the job's typed config (load mode, query limit, full refresh), plus partition range, priority, reason.

**Runtime limits** (Jobs drawer). Start-to-close, schedule-to-start, max run time, SLA ("must finish by 06:00"), with the Temporal timeout each maps to.

**Dead-letter queue** (Operate). Parked records: source, count, oldest, error. Replay, Discard (reason required).

## Build rules
- Same tokens, same ledger engine (`ui/src/js/list.js`); no new dependencies.
- Prototypes use sample data; API wiring comes with the FastAPI service.
- Each new screen is added to the smoke test (`ui/test/smoke.mjs` clicks every route).

## Status (20 Dec)
All four phases are prototyped in `ui/` on sample data (screenshots in `design/screenshots/parity/`):
- Phase 1: Automation (Schedules, Sensors, Calendars), Run with config, Runtime limits.
- Phase 2: Lineage (global, follow up and down, column list), asset Partitions (second dimension, retry failed) and Materializations, Sources with watermarks.
- Phase 3: Approvals, Dead-letter queue, Runs timeline.
- Phase 4: Forecast, Critical path and Step cache (Run page), Cost (Governance tab), Run archive (Runs tab), Integrations (Settings tab).

Next: wire to the FastAPI control plane; typed Run with config fields come from each job's config model; real Forecast needs run history in the state DB.
