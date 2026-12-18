# Orchestrator comparison website

Added 2026-12-18. The site is `site/index.html` (one static file, no build, works offline and on phones). Its data block is the single source for the 13-tool data-feature matrix; this note records only what is new and where it came from.

## What the site adds to earlier research

- **Data-feature matrix**: 51 features x 12 tools + our plan, grouped by data model, ingestion, triggers, execution, quality, governance, observability, dev experience. Rows marked ◆ reuse the sourced matrix in [orchestrator-comparison.md](../research/orchestrator-comparison.md); new rows and new columns (Kestra, Flyte, Lakeflow, Data Factory, Step Functions) are from product docs and general knowledge, flagged as such on the page.
- **How each feature lands on Temporal**: per row, Temporal primitive (T), framework-built (B) or external (X), plus phase. Pattern diagrams for asset materialization, sensors, deadlines, approvals and backfills.
- **State DB design (proposal)**: Temporal stays the source of truth for runs; the framework DB holds data state. State is written only by activities (never workflow code); a control-plane reconciler fixes the runs cache from `list_workflows`. 13 proposed tables and a Dagster-storage-to-ours mapping are on the "State DB and UI" page.

## New facts checked in primary sources (18 Dec 2026)

- Airflow 3.2.0 (7 Apr 2026): partitioned assets (AIP-76), partition-aware backfills, multiple deadline alerts, HITL approval history. https://airflow.apache.org/blog/airflow-3.2.0/
- Prefect 3 has assets (`@materialize`) with cross-flow lineage; no partitions or freshness on the concepts page. https://www.prefect.io/docs/v3/concepts/assets
- Kestra assets (lineage, OpenLineage export via AssetShipper, Acquire/Release locks) are Enterprise and Cloud only. https://kestra.io/docs/enterprise/governance/assets

## Open

- Matrix cells not marked ◆ should be checked before any buying or design decision.
- Postgres vs MySQL for the framework DB is still open (Postgres recommended).
