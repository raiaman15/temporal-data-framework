# Decisions

## 20 Dec 2026: Dispatch Board is the UI; the code is the source of truth
Aman chose Design B (interface-design skill, "Dispatch Board") over the Claude design canvas and asked for it in `ui/`. `ui/src` is now hand-written plain JavaScript, no template runtime and no canvas import (`design/canvas` moved to `design/archive/canvas`). Dark mode, paging, top search, phone layout, dialogs and the loading, empty and error states were added on top of the prototype. Sample data is generated (`js/gen.js`) so paging and search have realistic volume; it goes away when the control plane is wired in.

## 20 Dec 2026: coded UI has no third-party UI code
The plan was to rebuild `ui/` on TailAdmin free (MIT). Instead `ui/` runs the design's own screens with a small template runtime and the design-system tokens. Reason: the design is already finished markup, so a template adds a second copy to keep in sync, and this way there is nothing to attribute. TailAdmin stays allowed if a later screen needs it.

## 20 Dec 2026: `ui/src` is imported from `design/canvas` (superseded the same day, see below)
`npm run import` in `ui/` rebuilds `ui/src` from the canvas files, so a design change reaches the coded UI in one command. When screens start reading the API, stop importing those screens and edit them directly.
