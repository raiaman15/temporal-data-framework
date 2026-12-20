# Admin UI explorations: two design skills, same screens

Side-by-side test of two Claude design skills on the same job: redesign the framework's admin UI. **Exploration only.** Nothing here is wired into `ui/` or the design canvas, and `ui/` is unchanged.

| | Design A | Design B |
|---|---|---|
| Skill | [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | [interface-design](https://github.com/Dammyjay93/interface-design) |
| How it works | Search engine over CSV style, colour, font, UX databases. Generates a design system from a query. | A written method: intent, domain exploration, signature, rejected defaults, then a `system.md`. No tooling. |
| Folder | `ui-ux-pro-max/` | `interface-design/` |
| Name | Dark dashboard (generated) | Dispatch Board (designed) |
| Look | Dark slate, green accent, Fira Code and Fira Sans. Light theme toggle. | Warm paper, ink, signal-lamp colours, Newsreader, Instrument Sans, IBM Plex Mono. Light only. |
| Layout | Sidebar, KPI strip, table, right panel. | Sidebar, one sentence of state, ledger rows, docked drawer. |
| Signature | None | **Run strip**: last 24 outcomes on every job row |

Both use the same sample data (`shared/data.js`, copied from the coded UI) and the same hand-drawn icons (`shared/icons.js`), so differences are design, not content.

## Update 20 Dec (evening): Design B is now the real UI

Design B moved to `ui/` (see `ui/README.md`). The folder `interface-design/` no longer exists here; its tokens are in `ui/.interface-design/system.md`. `shared/` is kept only because Design A reads it. The text below describes the prototype stage.

## Update 20 Dec: Design B is now the full prototype

Aman chose Design B (tokens included). `interface-design/` now has all 14 screens of the current nav, on the same sample data as the coded UI, and the click-through works: tabs, filters, search, row drawers, bulk select, the credential-rotation form. Buttons that would change something show "Prototype only. Nothing is sent." Design A stays as the comparison.

Open `interface-design/index.html` in a browser (no build). Screens: Overview, Runs (with Backfills), Run detail, Alerts (with Rules), Jobs, Assets, Asset detail, Quality (with Schema changes), Governance (Retention, Personal data), Workers (Task queues, Deployments, Limits), Utilities, Credential rotation (Rotate, History), Activity, Settings (route `#setup`).

How it is built: `app.js` (shell, routes, Overview, Jobs, Run, Asset), `screens/list.js` (one generic ledger screen: header, tabs, filters, search, bulk bar, rows, pager, docked drawer), `screens/lists.js` (config for each list screen), `screens/credential.js` (the rotation form). Tokens and decisions: `interface-design/.interface-design/system.md`.

Phone: tables scroll sideways inside their section, navigation is a scrolling bar, the drawer becomes a bottom sheet. Usable, not polished.

All 14 screens (`screenshots/full-*.png`, drawers open where a row is selected):

| | | |
|---|---|---|
| ![](screenshots/full-overview.png) | ![](screenshots/full-runs.png) | ![](screenshots/full-run.png) |
| ![](screenshots/full-alerts.png) | ![](screenshots/full-jobs.png) | ![](screenshots/full-assets.png) |
| ![](screenshots/full-asset.png) | ![](screenshots/full-quality.png) | ![](screenshots/full-governance.png) |
| ![](screenshots/full-workers.png) | ![](screenshots/full-utilities.png) | ![](screenshots/full-cred.png) |
| ![](screenshots/full-activity.png) | ![](screenshots/full-setup.png) | |

Known gaps: light theme only, 24-run strips are generated from a fixed hash (the real UI needs a per-job run history), no real paging, search box in the top bar does nothing, the framework name is a placeholder.

## Look at them

Open `ui-ux-pro-max/index.html` or `interface-design/index.html` in a browser. No build, no server. Screens: Overview, Jobs, Run detail (`#run`), Asset detail (`#asset`). Other nav items show a stub. Fonts load from Google Fonts when online.

Screenshots (1440 px and 390 px phone) are in `screenshots/`: `a-*.png` and `b-*.png`.

| Screen | A | B |
|---|---|---|
| Overview | ![](screenshots/a-overview.png) | ![](screenshots/b-overview.png) |
| Jobs | ![](screenshots/a-jobs.png) | ![](screenshots/b-jobs.png) |
| Run detail | ![](screenshots/a-run.png) | ![](screenshots/b-run.png) |
| Asset detail | ![](screenshots/a-asset.png) | ![](screenshots/b-asset.png) |

## What each skill produced

**A: ui-ux-pro-max.** Command: `search.py "<query>" --design-system --persist --preview --tokens css --density 8 --variance 3 --motion 2`. Output is in `ui-ux-pro-max/design-system/data-framework/`: `MASTER.md`, `tokens.css`, `tokens.json` (W3C format), `preview.html`.
- Picked the style "Minimalism & Swiss", page pattern "App Shell (Sidebar + Filterable Data Table + Detail Panel)", Fira Code and Fira Sans, dark slate with a green accent.
- Good: fast, repeatable, exports tokens a developer can import, density and motion dials, light and dark, built-in accessibility checklist.
- Weak: it classed the product as "Smart Home/IoT Dashboard". The component CSS it wrote contradicts its own density dial (12/24 px button padding, cards that lift on hover). One green is both the call-to-action and the "succeeded" colour. It gave no status colours beyond red, so I added them. Chart search for timeline and lineage returned funnel and streaming charts, so those were my own work.
- Net: a sound, safe, dark-SaaS baseline. Layout and the screens themselves were still my decisions.

**B: interface-design.** Method followed in full; the result is `interface-design/.interface-design/system.md` (intent, domain, signature, rejected defaults, tokens, patterns, decisions).
- Rejected four defaults and replaced them: KPI cards became one sentence ("6 things need you."), status pills became a lamp plus a word, the repeated timeline and steps table became one dispatch diagram where each lane is a step, tabs became one page with a section index.
- Signature: the run strip (24 ticks per job). It replaces several status columns, scales to 100+ jobs and shows flapping a single status cannot.
- Good: clearly its own look, fewer elements per screen, every decision has a written reason.
- Weak: no generated tokens, no checklist, so accessibility and states were my own discipline. Light theme only. Serif headings are a taste call for an enterprise tool. The phone layout of the Jobs table is rough (header overlaps while scrolled).

## Comparison

| Criterion | A | B |
|---|---|---|
| Distinct from a generic admin template | Low | High |
| Information per screen (less is more) | Medium: KPI strip, table, chart, panel | High: fewer parts, steps and timeline merged |
| Handles 100+ jobs | Table with filters | Table with filters **and** run strip per row |
| Run detail | Timeline plus steps table plus panel (same steps shown twice) | One diagram, event history below, drawer |
| Developer hand-off | Strong: tokens in CSS and JSON | Weak: values in markdown only |
| Dark mode | Yes (toggle) | Not yet (token swap needed) |
| Phone | Usable | Needs work on tables |
| Effort to get a first result | Minutes | Needs design thinking up front |
| Risk | Looks like every dark dashboard | Needs a run history store for the strip; serif is a bet |

## My suggestion (one view, not a decision)

Take B's structure and A's plumbing. Use B's ideas (run strip, merged dispatch diagram, one-sentence overview, no tabs, docked drawer) and A's token pipeline (CSS and JSON tokens, dark mode swap, density dial, accessibility checklist). That is a design decision for Aman; nothing is merged.

## Limits

- 4 of 14 screens, static sample data, no real API.
- Fonts and the `shared/icons.js` set: icons are hand-drawn here; fonts come from Google Fonts (see `../../THIRD_PARTY_NOTICES.md`).
- Both skills were run once, by one model, so a second run would differ. B in particular depends on the quality of the domain exploration.
