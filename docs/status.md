# Status

Updated 20 Dec 2026 (evening).

- Research: orchestrator landscape and Temporal capabilities in `docs/research/`; comparison site in `site/`.
- Design: **Dispatch Board** (warm paper, run strip per job, drawer detail), chosen 20 Dec from two skill-made explorations (`design/explorations/`). Tokens and rules: `ui/.interface-design/system.md`. The earlier Claude design canvas is in `design/archive/canvas/`; feature gaps from it are in `design/feature-ui-plan.md` and must be redone in the new look.
- Coded UI: `ui/` runs all 14 Dispatch Board screens on generated sample data, light and dark, with paging, search, dialogs, empty/loading/error states and a phone layout (`ui/README.md`). Tests: `npm test` in `ui/`.
- Not started: Python framework (assets, jobs, workers), FastAPI control plane, CLI, integrations.

## Open
- Dagster parity (`docs/plan/dagster-parity.md`): phase 1 to 3 prototypes are in `ui/` (Automation, Sources, Approvals, Dead-letter queue, Lineage, asset Partitions and Materializations, Run with config, Runtime limits). Screenshots in `design/screenshots/parity/`. Still to build: Runs timeline, Forecast, Critical path, Cache, Cost, Run archive, Integrations page, typed fields from real job config.
- Feature gaps 4 to 11 (sources and watermarks, and so on) are not in the Dispatch Board UI yet.
- Wire `ui/` to the FastAPI control plane once it exists.
- Fonts load from Google Fonts (Newsreader, Instrument Sans, IBM Plex Mono); bundle them if the app must work fully offline.
- Exploration (not adopted): two redesigns made with design skills, `design/explorations/README.md`.
