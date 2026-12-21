# Decisions

## 21 Dec 2026: deployment answers (Aman)
- State store: one SQL database per team. Default MySQL 8; switchable to Postgres and back at any time (`tdf db migrate` + `tdf db copy`). Framework stays database-agnostic via SQLAlchemy 2.x + Alembic; prefixed tables on MySQL, own schema on Postgres. Details: `docs/architecture/deployment.md` section 5a.
- Temporal is assumed to exist; the framework ships no Temporal server deploy.
- One control plane per team, in the same Kubernetes namespace as the workers.
- People log in to the control plane with generic OIDC (any provider), allowlist plus group-to-role map. Explained in `docs/architecture/deployment.md` section 8a.
- Repo carries no company names; checked 21 Dec (none found, `docs/migration-plan.md` included).
- Internal jobs run in a separate local FastAPI app, `utility`, on `localhost:8080`. The UI in this repo is the reference until its screens move there. It runs local jobs only (no Temporal) and has no login, since it listens on localhost only.

## 21 Dec 2026: deployment docs are vendor-neutral
Aman: the repo is meant to be open source for any company on a similar architecture, so docs carry no company, team or repo names. Deployment reference: `docs/architecture/deployment.md`.

## 20 Dec 2026: Dispatch Board is the UI; the code is the source of truth
Aman chose Design B (interface-design skill, "Dispatch Board") over the Claude design canvas and asked for it in `ui/`. `ui/src` is now hand-written plain JavaScript, no template runtime and no canvas import (`design/canvas` moved to `design/archive/canvas`). Dark mode, paging, top search, phone layout, dialogs and the loading, empty and error states were added on top of the prototype. Sample data is generated (`js/gen.js`) so paging and search have realistic volume; it goes away when the control plane is wired in.

## 20 Dec 2026: coded UI has no third-party UI code
The plan was to rebuild `ui/` on TailAdmin free (MIT). Instead `ui/` runs the design's own screens with a small template runtime and the design-system tokens. Reason: the design is already finished markup, so a template adds a second copy to keep in sync, and this way there is nothing to attribute. TailAdmin stays allowed if a later screen needs it.

## 20 Dec 2026: `ui/src` is imported from `design/canvas` (superseded the same day, see below)
`npm run import` in `ui/` rebuilds `ui/src` from the canvas files, so a design change reaches the coded UI in one command. When screens start reading the API, stop importing those screens and edit them directly.

## 20 Dec 2026: UI copy is terse, not sentences
Aman: descriptions and subheadings should be less wordy and "robotic"; full sentences are not needed when space is tight. Rules (`ui/.interface-design/system.md`): noun phrases and `Key: value` over sentences; one idea per line; no filler (every, the, a, which); numbers as digits; detail on hover (tab tooltips, drawers). All ledes, notes, dialog text, drawer text and sample data were rewritten to this rule (PR for this thread).
UX changes in the same pass: tabbed lists no longer repeat the tab name as a heading (note moves to the tab tooltip); the list counter shows only while filtering ("3 of 132") since tabs and pager already carry totals; the page head keeps its action button top right when the summary line wraps; Task queues drops two columns on phones so cells are not unlabeled numbers.
