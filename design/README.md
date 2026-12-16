# Design

UI designs for the framework's data UI, made in Claude design. All data is sample data and the product name is a placeholder.

## Current design: `canvas/`

A clean, professional look based on the company's public brand colours: navy sidebar, magenta for primary actions, Inter and JetBrains Mono fonts. It uses our own logo mark and name; no the company logo is used.

Top-level pages stay lean. Credentials are always shown masked; the design holds no real secrets. Details open on click (side panels, detail pages, tabs) or on hover (tooltips on charts, graph nodes, statuses and waves).

| Screen | File | Lean page shows | Click or hover shows |
|---|---|---|---|
| Overview | `Main.dc.html` | 4 KPI tiles, items that need attention, runs chart | Tile and bar tooltips, last 24 hours or 7 days |
| Assets | `Assets.dc.html` | Lineage graph or list, group filter | Node tooltip; click opens asset detail |
| Jobs | `Jobs.dc.html` | Data and operations jobs with trigger and last run | Hover shows the assets a job builds; side panel with runs, queue and owner |
| Asset detail | `AssetDetail.dc.html` | 3 stats and a run-time chart | Tabs for partitions and checks, bar and partition hover |
| Runs | `Runs.dc.html` | Run list with status filter | Status tooltip; click opens run detail |
| Run detail | `RunDetail.dc.html` | Step timeline with retries | Step tooltips, errors or all events |
| Backfills | `Backfills.dc.html` | Backfill list with progress | Side panel with partitions, or a new-backfill form |
| Checks | `Checks.dc.html` | Check list with result filter | Result tooltip; side panel with SQL and sample rows |
| Automation | `Automation.dc.html` | Reconciler status, schedule switches | Cron tooltip, sensors and decision log tabs |
| Internal jobs | `InternalJobs.dc.html` | Local-only jobs, local runner and 1Password status | Hover lists the credentials; Run opens a panel with the command and masked credentials |
| Internal job detail | `InternalJobDetail.dc.html` | Snowflake key-pair rotation: key age, next due | Steps with the command on hover, 1Password references, run history tab |
| Migration | `Migration.dc.html` | Overall progress and 4 wave cards | Wave tooltip and filter; side panel with switch-over steps |
| Sidebar, Top bar | `SideNav.dc.html`, `TopBar.dc.html` | Shared components | |

`canvas.json` holds the board layout. These are Claude design canvas files and need the Claude design runtime to render.
View the live canvas here: [Temporal data framework UI mockup](https://claude.ai/artifact/HvMo74QQk8GpukmP74mYK3).

## Colours

Based on the company's public brand colours (magenta `#E1126E`, navy `#141938`), with supporting shades checked for text contrast.

| Use | Colour |
|---|---|
| Sidebar | `#141938` (hover and active `#262C55`) |
| Primary action | `#E1126E` (white text), tint `#FCE8F1` |
| Links | `#B80E59` (hover `#8F0B45`) |
| Success | dot `#14A06F`, text `#0B6B4B`, background `#E6F5EF` |
| Failure | dot `#E5483B`, text `#B42318`, background `#FDECEA` |
| Warning | dot `#F5A524`, text `#8A5300`, background `#FFF3DC` |
| Running | dot `#3B6BF0`, text `#2453D4`, background `#E9EEFC` |
| Page | `#F5F6FA`, borders `#E3E5EE`, muted text `#5F6485` |

Fonts: Inter and JetBrains Mono (SIL Open Font License), standing in for the company's own typeface.

## Earlier design: `archive/dagster-style/`

The Dagster-inspired version (navy top bar, blurple accent, Geist fonts), kept for reference.

## Earlier sketch: `mockup/`

First 3-screen sketch with neutral styling, kept for reference.

## Coded UI

The coded UI in [`ui/`](../ui/README.md) is a first Tailwind prototype. It will be rebuilt on TailAdmin's free version (MIT licence) using the current design.
