# Status

Updated 20 Dec 2026 (night): UI copy tightened (see decisions).

- Architecture: generic deployment reference (components, topologies, Kubernetes runtime, security) in `docs/architecture/deployment.md`; draft with open questions.
- Research: orchestrator landscape and Temporal capabilities in `docs/research/`; comparison site in `site/`.
- Design: **Dispatch Board** (warm paper, run strip per job, drawer detail), chosen 20 Dec from two skill-made explorations (`design/explorations/`). Tokens and rules: `ui/.interface-design/system.md`. The earlier Claude design canvas is in `design/archive/canvas/`; feature gaps from it are in `design/feature-ui-plan.md` and must be redone in the new look.
- Coded UI: `ui/` runs all 14 Dispatch Board screens on generated sample data, light and dark, with paging, search, dialogs, empty/loading/error states and a phone layout (`ui/README.md`). Tests: `npm test` in `ui/`.
- Not started: Python framework (assets, jobs, workers), FastAPI control plane, CLI, integrations.

## Open
- Dagster parity (`docs/plan/dagster-parity.md`): all four phases are prototyped in `ui/` on sample data, screenshots in `design/screenshots/parity/` (PR 8). Next: wire to the control plane.
- Feature gaps 1 to 11: the check in `docs/findings/ui-vs-feature-matrix.md` was made before the parity work (PR 8) landed, so many of its "missing" rows may now be built. Re-run the check against current `ui/`.
- Wire `ui/` to the FastAPI control plane once it exists.
- Fonts load from Google Fonts (Newsreader, Instrument Sans, IBM Plex Mono); bundle them if the app must work fully offline.
- Exploration (not adopted): two redesigns made with design skills, `design/explorations/README.md`.
