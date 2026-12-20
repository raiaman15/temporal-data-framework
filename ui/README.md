# Data UI

The framework's web UI: 14 desktop screens (Overview, Runs, Run detail, Alerts, Jobs, Assets, Asset detail, Quality, Governance, Workers, Utilities, Credential rotation, Activity, Settings). Built from the latest design in `../design/canvas/`. All data is sample data for now.

## Run it

```bash
npm install
npm run build   # writes dist/index.html and dist/img/
npm test        # build, then open every screen in jsdom and click every button
```

Open `dist/index.html` in a browser. No server needed. Screens are at `#/Jobs`, `#/RunDetail` and so on.

## How it is built

```
design/canvas/*.dc.html ──npm run import──▶ src/ ──npm run build──▶ dist/index.html
```

- `src/engine.js`: small template runtime (`{{ }}` bindings, `sc-if`, `sc-for`, event handlers, DOM patching so focus and animations survive a click).
- `src/base.js`: logic shared by all screens (rows, panels, charts, lineage flow, forms, timeline).
- `src/screens/*.js`: one class per screen. It holds the sample data and returns what to show.
- `src/templates/`: the page layout, the Run detail layout, side navigation and top bar.
- `src/tokens.css`, `src/app.css`: design-system tokens and the few global styles.
- `scripts/import-canvas.mjs`: re-imports the design. It overwrites `src/` (except `engine.js` and `app.js`). Edit the design, then import, or edit `src/` and stop importing.

## Next: real data

Each screen class has one `data()` method. To wire a screen to the control plane, make `data()` return the same shape from the FastAPI service. Nothing else changes.

## Design rules it follows

- Desktop first (900 px and up). Phones see "Open on a laptop".
- Same layout on every screen: header, three tiles, one switch, one card, side panel.
- No third-party UI code, nothing that needs attribution. Fonts load from Google Fonts when online (see `../THIRD_PARTY_NOTICES.md`).
