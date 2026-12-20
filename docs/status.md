# Status

Updated 20 Dec 2026 (night): UI copy tightened (see decisions).

- Research: orchestrator landscape and Temporal capabilities in `docs/research/`; comparison site in `site/`.
- Design: **Dispatch Board** (warm paper, run strip per job, drawer detail), chosen 20 Dec from two skill-made explorations (`design/explorations/`). Tokens and rules: `ui/.interface-design/system.md`. The earlier Claude design canvas is in `design/archive/canvas/`; feature gaps from it are in `design/feature-ui-plan.md` and must be redone in the new look.
- Coded UI: `ui/` runs all 14 Dispatch Board screens on generated sample data, light and dark, with paging, search, dialogs, empty/loading/error states and a phone layout (`ui/README.md`). Tests: `npm test` in `ui/`.
- Not started: Python framework (assets, jobs, workers), FastAPI control plane, CLI, integrations.

## Open
- Dagster parity (`docs/plan/dagster-parity.md`): all four phases are prototyped in `ui/` on sample data, screenshots in `design/screenshots/parity/` (PR 8). Next: wire to the control plane.
- Feature gaps 4 to 11 (sources and watermarks, and so on) are not in the Dispatch Board UI yet.
- Wire `ui/` to the FastAPI control plane once it exists.
- Fonts load from Google Fonts (Newsreader, Instrument Sans, IBM Plex Mono); bundle them if the app must work fully offline.
- Exploration (not adopted): two redesigns made with design skills, `design/explorations/README.md`.
