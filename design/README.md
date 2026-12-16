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

Tested on Dec 16 in Chrome at 375, 390, 1440 and 1512 wide: no sideways scroll and nothing past the right edge on any of the 12 screens. Before and after pictures are in `screenshots/`.

| Screen | File | Card shows | Switch |
|---|---|---|---|
| Overview | `Main.dc.html` | Items that need attention, or runs per hour | Needs attention / Runs today |
| Assets | `Assets.dc.html` | Assets that need a look, or lineage of all 15 | Needs a look / Lineage |
| Asset detail | `AssetDetail.dc.html` | Build time chart, partition grid or checks | Build time / Partitions / Checks |
| Jobs | `Jobs.dc.html` | Data and operations jobs | All / Data / Operations |
| Runs | `Runs.dc.html` | Latest, failed or running runs | Latest / Failed / Running |
| Run detail | `RunDetail.dc.html` | Steps with a time bar, or events | Steps / Events |
| Backfills | `Backfills.dc.html` | Backfills with progress; button opens a new-backfill form | All / Running / Ended |
| Checks | `Checks.dc.html` | Checks; panel shows the SQL | All / Needs attention |
| Automation | `Automation.dc.html` | Schedules (on/off in the panel), sensors, reconciler decisions | Schedules / Sensors / Decisions |
| Migration | `Migration.dc.html` | 4 waves, or the pipelines in one wave with switch-over steps | All waves / Wave 1 to 4 |
| Internal jobs | `InternalJobs.dc.html` | Local-only jobs; panel shows the command and masked 1Password credentials | All / Due now |
| Internal job detail | `InternalJobDetail.dc.html` | Snowflake key-pair rotation steps, credentials, history | Steps / Credentials / History |
| Sidebar, Top bar | `SideNav.dc.html`, `TopBar.dc.html` | Shared desktop components | |

Detail screens (asset, run, internal job) show one sample each. `canvas.json` holds the board layout: desktop screens in four rows, mobile screens in one row below. These are Claude design canvas files and need the Claude design runtime to render. The earlier, denser version of this design is in the git history (commit `5eb5708`).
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
