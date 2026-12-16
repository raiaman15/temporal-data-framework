# Design

UI designs for the framework's data UI, made in Claude design. All data is sample data and the product name is a placeholder.

## Current design: `canvas/`

A clean, professional look based on the company's public brand colours: navy sidebar, magenta for primary actions, Inter and JetBrains Mono fonts. It uses our own logo mark and name; no the company logo is used. Credentials are always shown masked; the design holds no real secrets.

### One layout on every screen ("less is more")

Every screen uses the same five parts, so all screens have about the same amount on them:

1. Header: optional back link, title, one line of context, at most one main button.
2. Three stat tiles.
3. One switch (filter or view), when the screen needs one.
4. One card holding one thing: a list of up to 6 rows ("Show all" for the rest), a chart, a partition grid or a lineage view.
5. A side panel that opens from any row or from the main button, with the details and actions.

Tables are replaced by list rows, and floating tooltips by a fixed line under the chart, grid or lineage that updates on hover, focus or tap. So everything works with touch.

### Mobile

Every screen has a mobile version (`Mobile<Screen>.dc.html`, 390 wide). It is the same screen with the `layout` prop set to `mobile`: a navy top bar with a menu button that opens the navigation, tighter spacing, the lineage view stacked, and side panels taking the full screen. In the coded UI this becomes one responsive page using CSS breakpoints, not separate pages.

The screens are responsive by CSS, so the `auto` layout already adapts to the window width:

- **900px and up (laptop, primary):** sidebar navigation, full layout. Tuned for MacBook Air and Pro widths (1440 and 1512).
- **Below 900px:** the sidebar becomes a navy top bar with a menu button and a navigation sheet.
- **640px and below (phones):** one column, 16px page padding, tiles in a row of three with smaller numbers, switches stretch to full width and wrap instead of scrolling, row names and details wrap instead of being cut off, side panels take the full screen, charts and the partition grid get Previous and Next buttons (40px) to step through bars.
- **360px and below:** tighter padding for small phones.

Tested on Dec 16 in Chrome at 375, 390, 1440 and 1512 wide: no sideways scroll and nothing past the right edge on any of the first 12 screens. The 5 screens added next (Deadlines, Schedules, Workers, Activity, Settings) use the same layout and were checked by rendering, not yet in Chrome. Before and after pictures are in `screenshots/`. The 5 screens added on Dec 16 evening (Cost, Governance, Smoke tests, Credentials, Alerts), the Jobs alert toggles and the Quality screen were checked by rendering only.

| Group | Screen | File | Card shows | Switch |
|---|---|---|---|---|
| Monitor | Overview | `Main.dc.html` | Items that need attention (incl. an approval to answer and a deadline at risk), or runs per hour | Needs attention / Runs today |
| Monitor | Runs | `Runs.dc.html` | Latest, failed or running runs; "Bulk action" re-runs, cancels, stops or lowers priority by filter | Latest / Failed / Running |
| Monitor | Run detail | `RunDetail.dc.html` | Steps with a time bar, events, or "Talk to run" (signals, queries, updates); Actions: re-run from failed step, pause, cancel, stop | Steps / Events / Talk to run |
| Monitor | Deadlines | `Deadlines.dc.html` | Finish-by, start-by, max run time and freshness deadlines, with predicted finish | Needs attention / All |
| Monitor | Backfills | `Backfills.dc.html` | Backfills with progress; new backfill with priority | All / Running / Ended |
| Monitor | Cost | `Cost.dc.html` | Snowflake credits per day, per job (from query tags), and monthly budgets that alert or pause schedules | By day / By job / Budgets |
| Data | Assets | `Assets.dc.html` | Assets that need a look, or lineage of all 15 | Needs a look / Lineage |
| Data | Asset detail | `AssetDetail.dc.html` | Build time chart, partition grid or checks | Build time / Partitions / Checks |
| Data | Jobs | `Jobs.dc.html` | Data and operations jobs. Each row has Slack and PagerDuty on-failure toggles; the panel adds Jira, retries, time limit, concurrency pool, tier and cost | All / Data / Operations |
| Data | Quality | `Checks.dc.html` | Checks (tests, freshness, volume; panel shows the SQL), data contracts, and schema changes held for a decision | Checks / Contracts / Schema changes |
| Data | Governance | `Governance.dc.html` | Retention policies with dry run and approval over 1M rows, personal data (PII) classes and masking, column lineage, tags and OpenMetadata sync | Retention / PII / Lineage / Tags |
| Operate | Schedules | `Schedules.dc.html` | Schedules (hold, skip next run, overlap policy), next 30 days, business calendars | Schedules / Next 30 days / Calendars |
| Operate | Automation | `Automation.dc.html` | Sensors (with must-arrive-by), reconciler decisions | Sensors / Decisions |
| Operate | Workers | `Workers.dc.html` | Task queue backlog, worker versions (ramp, roll back), shared limits | Task queues / Versions / Limits |
| Operate | Smoke tests | `SmokeTests.dc.html` | Post-deploy smoke test: every active job runs once in dev with a deadline; the new worker version ramps only when they pass | Latest run / Failed / Deploys |
| Operate | Internal jobs | `InternalJobs.dc.html` | Local-only jobs; panel shows the command and masked 1Password credentials | All / Due now |
| Operate | Internal job detail | `InternalJobDetail.dc.html` | Snowflake key-pair rotation steps, credentials, history | Steps / Credentials / History |
| Operate | Credentials | `Credentials.dc.html` | Every Snowflake key pair with age against the 90-day policy; Rotate runs the 5-step rotation on this machine, old-key removal off by default | All / Due soon / History |
| Operate | Alerts | `Alerts.dc.html` | Alert routes (event, jobs, destination, grouping, quiet hours), alerts sent, channels (Slack, PagerDuty, Jira) | Routes / Sent / Channels |
| Admin | Activity | `Activity.dc.html` | Every action with who, why and the Temporal filter used | All / Bulk actions |
| Admin | Settings | `Settings.dc.html` | Connections (Temporal, Temporal UI, state database, Snowflake, 1Password) and which Temporal features the server supports | Connections / Temporal features |
| Admin | Migration | `Migration.dc.html` | 4 waves, or the pipelines in one wave with switch-over steps | All / Wave 1 to 4 |
| | Sidebar, Top bar | `SideNav.dc.html`, `TopBar.dc.html` | Shared desktop components; the top bar has a "Temporal UI" link | |

The top bar (and the mobile header) links to the standard Temporal UI, and side panels deep-link to the same run, schedule, task queue or worker deployment there. Actions that change something ask for a reason, which goes to the activity log. Features the Temporal server does not support yet are shown as off in Settings with the server setting they need. See "The local control app" in `docs/migration-plan.md` for the architecture and the research behind each screen.

Detail screens (asset, run, internal job) show one sample each. `canvas.json` holds the board layout: desktop screens three to a row, mobile screens in one row below. These are Claude design canvas files and need the Claude design runtime to render. The earlier, denser version of this design is in the git history (commit `5eb5708`).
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
