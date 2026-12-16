# Design

UI designs for the framework's data UI, made in Claude design. All data is sample data and the product name is a placeholder.

## Current design: `canvas/`

A modern look inspired by Dagster: dark navy top bar, blurple accent, Geist fonts, and Dagster-like status colours. It uses our own logo and name, not Dagster's.

| Screen | File | What it shows |
|---|---|---|
| Overview | `Main.dc.html` | KPI cards, workflow timeline, asset health, items that need attention, recent runs |
| Asset lineage | `AssetGraph.dc.html` | Asset graph from sources to clean and semantic models, with zoom and a selected-asset panel |
| Catalog | `Catalog.dc.html` | Searchable asset list with filters and bulk actions |
| Asset detail | `AssetDetail.dc.html` | One asset: partitions, events, checks, runtime trend, upstream assets |
| Runs | `Runs.dc.html` | Run list, activity Gantt chart with retries, event log |
| Backfills | `Backfill.dc.html` | Backfills in progress and a launch form with priority and concurrency |
| Automation | `Automation.dc.html` | Eager reconciler decisions, schedules and sensors |
| Asset checks | `Checks.dc.html` | All checks, with the failing blocking check and what it holds back |
| Migration | `Migration.dc.html` | 60 pipelines in four waves, shadow-run comparison and switch-off steps |
| Top navigation | `TopNav.dc.html` | Shared header component |

`canvas.json` holds the board layout. These are Claude design canvas files and need the Claude design runtime to render.
View the live canvas here: [Temporal data framework UI mockup](https://claude.ai/artifact/HvMo74QQk8GpukmP74mYK3).

## Colours

| Use | Colour |
|---|---|
| Top bar | `#030615` |
| Accent | `#4F43DD` (hover `#302B8D`, tint `#EDECFC`) |
| Success | `#2ECC81` (text `#1C7D56`, background `#EAFAF2`) |
| Failure | `#C72A1C` (text `#7F2A29`, background `#FAECEB`) |
| Warning | `#FEA319` (text `#7A4E0F`, background `#FFEDD1`) |
| Queued | `#858FA1` (text `#3F485B`, background `#F0F1F3`) |
| Page | `#F7F8F9`, borders `#E1E3E8`, muted text `#5B6679` |

Fonts: Geist and Geist Mono (SIL Open Font License).

## Earlier sketch: `mockup/`

First 3-screen sketch with neutral styling, kept for reference.

## Coded UI

The coded UI in [`ui/`](../ui/README.md) is a first Tailwind prototype. It will be rebuilt on TailAdmin's free version (MIT licence) using the colours above.
