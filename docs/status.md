# Status

Updated 20 Dec 2026.

- Research: orchestrator landscape and Temporal capabilities in `docs/research/`; comparison site in `site/`.
- Design: 14 desktop screens in `design/canvas/` (Claude design), generated from `design-gen` in the project files. Feature gaps 1 to 4 approved or in review: `design/feature-ui-plan.md`.
- Coded UI: `ui/` runs all 14 screens on sample data (`ui/README.md`). Tests: `npm test` in `ui/`.
- Not started: Python framework (assets, jobs, workers), FastAPI control plane, CLI, integrations.

## Open
- Gap 4 (sources and watermarks) is in Aman's review. Gaps 5 to 11 are planned.
- Wire `ui/` to the FastAPI control plane once it exists.
- Final fonts: the design system uses stand-in Google Fonts.
- Exploration (not adopted): two redesigns made with design skills, `design/explorations/README.md`.
