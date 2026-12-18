# Orchestrator comparison website

Added 2026-12-18. The site is `site/index.html` (one static file, no build, works offline and on phones). Its data block is the single source for the 13-tool data-feature matrix; this note records only what is new and where it came from.

## What the site adds to earlier research

- **Data-feature matrix**: 51 features x 11 tools + our plan, grouped by data model, ingestion, triggers, execution, quality, governance, observability, dev experience. Rows marked ◆ reuse the sourced matrix in [orchestrator-comparison.md](../research/orchestrator-comparison.md); new rows and new columns (Kestra, Lakeflow, Data Factory, Step Functions) are our assessment from product docs, flagged as such on the page. Flyte is a tool card only: Flyte 1 docs are marked deprecated and Flyte 2 is in preview.
- **How each feature lands on Temporal**: per row, Temporal primitive (T), framework-built (B) or external (X), plus phase. Pattern diagrams for asset materialization, sensors, deadlines, approvals and backfills.
- **State DB design (proposal)**: Temporal stays the source of truth for runs; the framework DB holds data state. State is written only by activities (never workflow code); a control-plane reconciler fixes the runs cache from `list_workflows`. 13 proposed tables and a Dagster-storage-to-ours mapping are on the "State DB and UI" page.

## New facts checked in primary sources (18 Dec 2026)

- Airflow 3.2.0 (7 Apr 2026): partitioned assets (AIP-76), partition-aware backfills, multiple deadline alerts, HITL approval history. https://airflow.apache.org/blog/airflow-3.2.0/
- Prefect 3 has assets (`@materialize`) with cross-flow lineage; no partitions or freshness on the concepts page. https://www.prefect.io/docs/v3/concepts/assets
- Kestra assets (lineage, OpenLineage export via AssetShipper, Acquire/Release locks) are Enterprise and Cloud only. https://kestra.io/docs/enterprise/governance/assets

## Accuracy pass (18 Dec 2026)

Re-checked in official docs before a leadership review; the page's Sources lists every link.
- Airflow is at 3.4.0 (6 Nov 2026). 3.3.0 (6 Jul 2026) added a task and asset state store (cursors, watermarks) and more partition mappers. `max_consecutive_failed_dag_runs` auto-pauses a DAG (experimental), so auto-pause is Y, not P.
- Prefect acquired Dagster (announced 13 Jul 2026); Dagster OSS and Dagster+ continue.
- Prefect assets (Jun 2025) are documented for Prefect Cloud: marked paid-only.
- Dagster: asset health status is Dagster+ only; freshness policies are OSS, in preview, off by default; column lineage UI is Dagster+; schema change detection via contract checks (partial).
- Kestra: task cache (Y), PublicHoliday condition (business calendars partial), SLAs (MAX_DURATION, AVG_DURATION, EXECUTION_ASSERTION).
- Lakeflow Jobs has backfills.
- Temporal: archival is experimental (archive cell now partial); namespace retention is run history, not data, so data retention is N.
- Cells not confidently assessed show "not assessed" instead of a guess.

## Open

- Matrix cells not marked ◆ should be checked before any buying or design decision.
- Postgres vs MySQL for the framework DB is still open (Postgres recommended).
