# Design

UI designs for the framework's data UI, made in Claude design. All data is sample data and the product name is a placeholder.

> **Update 20 Dec 2026:** the current design is the **Dispatch Board** (see `explorations/README.md` for how it was chosen and `../ui/.interface-design/system.md` for its tokens). It is built in `../ui/`; the code is the source of truth. Everything below describes the earlier canvas, now in `archive/canvas/`.

## Earlier design: `archive/canvas/`

Follows the framework design system from Claude design (tokens copied into the canvas at `project/ds/brand/`): primary blue `#1F63E8` for primary actions, ink sidebar, Bricolage Grotesque headings, Hanken Grotesk text, JetBrains Mono labels. Screens use the system's tokens (`var(--color-primary)` and so on) in plain markup, not its React components, so the coded UI can use the same tokens with Tailwind. It uses our own logo mark and name. Credentials are always shown masked; the design holds no real secrets.

### Round 4: built for 100+ jobs

14 screens (down from 22), with search, filters, paging and bulk changes on every list, and only Temporal-native controls. See `ui-cleanup-plan.md` for what was merged or removed and why.

### One layout on every screen ("less is more")

Every screen uses the same five parts, so all screens have about the same amount on them:

1. Header: optional back link, title, one line of context, at most one main button.
2. Three stat tiles.
3. One switch (filter or view), when the screen needs one.
4. One card holding one thing: a list of up to 6 rows ("Show all" for the rest), a chart, a partition grid or a lineage view.
5. A side panel that opens from any row or from the main button, with the details and actions.

Tables are replaced by list rows, and floating tooltips by a fixed line under the chart, grid or lineage that updates on hover, focus or tap. So everything works with touch.

### Desktop only, compact, with hero images

The UI is built for laptop screens (900 pixels wide and up). On a phone every page shows "Open on a laptop" instead (`MobileMain.dc.html` shows it); alerts still reach people in Slack and PagerDuty. Spacing and type are compact so more fits on a MacBook screen.

Each page opens with a dark hero card: the title, one line of context and the main action on the left, and a background image on the right under a dark gradient so text stays readable. The images were generated with Gemini and live in `canvas/img/` (one per page; Settings and Migration reuse the Workers and Jobs images for now). In the canvas they are inlined as data URLs at build time. The coded UI should serve them as static files, lazy-loaded, and keep the gradient.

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
| Data | Assets | `Assets.dc.html` | Lineage flowchart Source → RAW → CLEAN → SEMANTIC by schema, or assets that need a look | Lineage / Needs a look |
| Data | Asset detail | `AssetDetail.dc.html` | Table-level lineage flowchart, build time chart, partition grid or checks | Lineage / Build time / Partitions / Checks |
| Data | Jobs | `Jobs.dc.html` | Ingestion, dbt and operations jobs. Each ingestion row has Auto dbt, Slack and PagerDuty switches; the panel shows source, RAW tables, retries, queue and tier | All / Ingestion / dbt / Operations |
| Data | Quality | `Checks.dc.html` | Checks (tests, freshness, volume; panel shows the SQL), data contracts, and schema changes held for a decision | Checks / Contracts / Schema changes |
| Data | Governance | `Governance.dc.html` | Retention policies with dry run and approval over 1M rows, personal data (PII) classes and masking, column lineage, tags and OpenMetadata sync | Retention / PII / Lineage / Tags |
| Operate | Schedules | `Schedules.dc.html` | Schedules (hold, skip next run, overlap policy), next 30 days, business calendars | Schedules / Next 30 days / Calendars |
| Operate | Automation | `Automation.dc.html` | Sensors (with must-arrive-by), reconciler decisions | Sensors / Decisions |
| Operate | Workers | `Workers.dc.html` | Task queue backlog, worker versions (ramp, roll back), shared limits | Task queues / Versions / Limits |
| Operate | Smoke tests | `SmokeTests.dc.html` | Post-deploy smoke test: every active job runs once in dev with a deadline; the new worker version ramps only when they pass | Latest run / Failed / Deploys |
| Operate | Utilities | `Utilities.dc.html` | Local-only tools, each with its own screen; list of all credentials | Utilities / Credentials |
| Operate | Credential rotation | `CredentialRotation.dc.html` | Generic rotation into 1Password and AWS Secrets Manager DEV/PROD; 16 value types (see credential-rotation.md) | Rotate / History |
| Operate | Credentials | `Credentials.dc.html` | Every Snowflake key pair with age against the 90-day policy; Rotate runs the 5-step rotation on this machine, old-key removal off by default | All / Due soon / History |
| Operate | Alerts | `Alerts.dc.html` | Alert routes (event, jobs, destination, grouping, quiet hours), alerts sent, channels (Slack, PagerDuty, Jira) | Routes / Sent / Channels |
| Admin | Activity | `Activity.dc.html` | Every action with who, why and the Temporal filter used | All / Bulk actions |
| Admin | Settings | `Settings.dc.html` | Connections (Temporal, Temporal UI, state database, Snowflake, 1Password) the RAW, CLEAN and SEMANTIC layer config, and which Temporal features the server supports | Connections / Data layers / Temporal features |
| Admin | Migration | `Migration.dc.html` | 4 waves, or the pipelines in one wave with switch-over steps | All / Wave 1 to 4 |
| | Sidebar, Top bar | `SideNav.dc.html`, `TopBar.dc.html` | Shared desktop components; the top bar has a "Temporal UI" link | |

The top bar links to the standard Temporal UI, and side panels deep-link to the same run, schedule, task queue or worker deployment there. Actions that change something ask for a reason, which goes to the activity log. Features the Temporal server does not support yet are shown as off in Settings with the server setting they need. See "The local control app" in `docs/migration-plan.md` for the architecture and the research behind each screen.

Detail screens (asset, run, internal job) show one sample each. `canvas.json` holds the board layout: desktop screens three to a row, and the phone page below. These are Claude design canvas files and need the Claude design runtime to render. The earlier, denser version of this design is in the git history (commit `5eb5708`).
View the live canvas here: [Temporal data framework UI mockup](https://claude.ai/artifact/HvMo74QQk8GpukmP74mYK3).

## Sample data model

Every screen uses one shared, configurable model (the `model()` method in each screen file):

- Ingestion jobs `ingest_salesforce`, `ingest_clari`, `ingest_cxsmapi`, `ingest_intercom`, `ingest_toggl`, `ingest_gainsight_px` and `ingest_cloud_api` load each source as is into `RAW.<SOURCE>.<TABLE>`.
- dbt builds `CLEAN.<SOURCE>.<TABLE>`: same schemas and tables as RAW.
- `dbt_semantic` builds SEMANTIC models with their own schemas (for example `SEMANTIC.CUSTOMER.CUSTOMER_360`, `SEMANTIC.REVENUE.ARR_DAILY`), joining CLEAN tables.
- Each ingestion job has an **Auto dbt** switch (Jobs row pill and side panel). On: CLEAN and then SEMANTIC build right after the load. Off: CLEAN builds in the nightly dbt run, drawn as a dashed line in lineage.
- Layers are configuration, shown in Settings, Data layers (`[layers.raw]`, `[layers.clean] mirror = "raw"`, `[layers.semantic]`).

## Lineage flowchart

Assets (by schema), Asset detail (by table) and Governance (by column) show lineage as a left-to-right flowchart: one column per layer, boxes with status, curved links. Picking a box highlights everything upstream and downstream and names its parents and children below. In the canvas this is plain HTML boxes over one SVG link layer.

For the coded UI: because the layers fix the columns, layout is simple and needs no library; keep the same HTML plus SVG approach. For large free-form graphs (column lineage across many models), use Cytoscape.js with the dagre layout (both MIT) for pan and zoom. Mermaid (MIT) is fine for static diagrams in docs.

## Colours

From the design system tokens.

| Use | Token |
|---|---|
| Sidebar | `--ink-900` `#071224`, active item white at 12% |
| Primary action | `--color-primary` `#1F63E8`, tint `#EAF1FE` |
| Links | `--color-text-link` `#1450C9` |
| Success | dot `#12A150`, text `#0C7A3C`, background `#E5F5EC` |
| Failure | dot `#E5484D`, text `#B7383C`, background `#FCE9E9` |
| Warning | dot `#E0921A`, text `#8A5300`, background `#FCF1DE` |
| Running | dot `#1F63E8`, text `#1450C9`, background `#EAF1FE` |
| Page | `#F4F6FA`, borders `#DDE3EC`, muted text `#51607B` |

Fonts: Bricolage Grotesque, Hanken Grotesk and JetBrains Mono (SIL Open Font License).

## Earlier design: `archive/dagster-style/`

The Dagster-inspired version (navy top bar, blurple accent, Geist fonts), kept for reference.

## Earlier sketch: `mockup/`

First 3-screen sketch with neutral styling, kept for reference.

## Coded UI

The coded UI is in [`ui/`](../ui/README.md) and now follows the Dispatch Board, not this canvas.
