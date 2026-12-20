# Data UI

The framework's web UI in the **Dispatch Board** design: 14 screens (Overview, Runs, Run detail, Alerts, Jobs, Assets, Asset detail, Quality, Governance, Workers, Utilities, Credential rotation, Activity, Settings). Sample data for now: 132 jobs, 61 runs, 68 assets and 99 checks, generated the same way on every load.

## Run it

```bash
npm install     # only jsdom, for the tests
npm run build   # writes dist/index.html (one file, no server needed)
npm test        # build, then open every screen in every state in jsdom and click through the main flows
```

Open `dist/index.html` in a browser. Screens are at `#jobs`, `#run`, `#cred` and so on. Add `?state=loading`, `?state=error` or `?state=empty` to any route to see that state, for example `#assets?state=error`.

## What is in it

- **Light and dark.** Follows the system setting; the moon/sun button in the top bar overrides it and is remembered.
- **Lists** (Jobs, Runs, Alerts, Assets, Quality, Governance, Workers, Utilities, Activity, Settings): tabs, filters, search, paging (10, 25 or 50 rows), select and bulk actions, and a side drawer. One generic screen, `src/js/list.js`, configured per page in `src/js/lists.js`.
- **Top search** (`/` or Cmd/Ctrl+K): jobs, assets, runs, checks, alerts and pages. Enter opens the result with its drawer.
- **Actions.** Dangerous or bulk actions open a dialog that lists what will be touched and takes an optional reason (this is what Temporal batch operations and the activity log record). Pause and Resume, Acknowledge, Approve and Snooze change what you see. New backfill, Add source, Run job and New retention policy open small forms. Everything else says so and sends nothing.
- **States:** loading skeleton, empty (nothing yet, or nothing matches with Clear filters), error with Try again, and not found.
- **Credential rotation** runs the whole flow: confirm, per-step progress, dry run.
- **Phones:** menu drawer, search button, rows become cards, the side drawer becomes a bottom sheet. The dispatch diagram scrolls sideways.

## How it is built

```
src/index.html  +  src/css/app.css  +  src/js/*.js  ──npm run build──▶  dist/index.html
```

- `js/data.js`, `js/gen.js`: sample data (hand-written, then grown to realistic size). Replace with API calls.
- `js/app.js`: shell, routes, Overview, Run detail, Asset detail.
- `js/ui.js`: theme, dialogs, the action table (`RULES`, `FORMS`), global search, keyboard.
- `js/list.js`, `js/lists.js`: the generic list screen and the config of each list page.
- `js/credential.js`: the rotation form.
- Design tokens and decisions: `.interface-design/system.md`.

## Next: real data

Each list page is a config whose `rows` is an array or a function returning rows. To wire a page to the control plane, return rows of the same shape from the FastAPI service (fetch in `render`, show the `?state=loading` view while waiting, `?state=error` on failure). `BX.act` in `ui.js` is the one place that turns a button into a request.

## Rules it follows

- No third-party UI code, nothing that needs attribution. Fonts load from Google Fonts when online (see `../THIRD_PARTY_NOTICES.md`) and fall back to system fonts.
- MacBook first; every screen also works on a phone.
- One layout everywhere: header, optional tabs, one list, side drawer.
