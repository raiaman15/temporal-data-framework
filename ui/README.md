# Data UI prototype

A clickable prototype of the framework's data UI. All data is sample data.

- Live copy: [Temporal data framework UI prototype](https://claude.ai/artifact/9ebh1xuZvpA1hJGu6rWksW)
- Offline: open `dist/prototype.html` in any browser. It is one file with no server needed.

## Screens

| Screen | What you can do |
|---|---|
| Overview | Asset health, runs per hour, blocking checks, migration progress, "needs attention" list |
| Asset graph | Pan and zoom; click an asset to light up its parents and children; filter by group |
| Assets | Search, filter by layer, status and engine; sort by name, freshness or rows |
| Asset detail | 60-day partition grid; click and Shift-click a range, then backfill it; checks, runs, lineage and definition tabs |
| Runs | Every run is a Temporal workflow; filter by status and trigger; open a run to see its steps, cancel or rerun |
| Backfills | Pause, resume, retry failed and cancel; new backfill form with a live preview of what will run |
| Automation | Eager reconciler status, its recent decisions, and switches to pause eager per asset |
| Checks | All checks, blocking or warn only, sorted with failures first |
| Dagster migration | 60 pipelines by wave: on Dagster, in shadow runs, or on Temporal, with parity results |

Also: command palette (`⌘K`, `Ctrl+K` or `/`), dark mode, mobile layout, toasts, and a two-step confirm instead of browser dialogs.

## Stack and licences

- Tailwind CSS 4 (MIT) for styling. Built at dev time; nothing loads from a CDN.
- Plain JavaScript. No UI framework, no chart library, no icon pack. Icons and charts are drawn in SVG for this project.
- System fonts, so no font files to license.
- Not copied from TailAdmin or any other template. TailAdmin's free edition is MIT too, but writing our own avoids even the notice.
- MIT needs no credit in the app. It only asks that the licence text stay with copies of the code. Tailwind's notice is kept as the comment at the top of the built CSS and in `THIRD_PARTY_NOTICES.md`.

## Build and test

```bash
npm install
npm run build   # Tailwind CSS, then dist/prototype.html
npm test        # loads every screen in jsdom and clicks through the main actions
npm run dev     # rebuild CSS on change, then open index.html
```

## For the real app

The prototype is for agreeing on screens and flows. For the shipped UI, keep Tailwind and pick one of:

- **FastAPI + Jinja + htmx**: server-rendered, fits a Python team, very little JavaScript. htmx is 0BSD (no notice needed).
- **React + Vite**: richer client, easier for the graph and partition grid. Both MIT.

Either way the data comes from the partition registry and the Temporal API, as in the migration plan.
