# Design System: Dispatch Board

Produced by following the `interface-design` skill (Dammyjay93/interface-design): intent, domain exploration, signature, rejected defaults, then system.md.

## Intent

- **Who:** a data-platform engineer, mid-morning or paged at night, scanning 100+ jobs to answer one question: what is broken, and can I fix it from here?
- **Must accomplish:** find what needs a human, decide (approve, re-run, pause), and move on. Verb: *dispatch*.
- **Feel:** calm like a station timetable, precise like a ledger. Quiet until something is wrong. Not a gaming dashboard, not a SaaS template.

## Domain exploration (before any visuals)

- **Domain:** timetable, dispatch board, signal lamp, switchyard, ledger, logbook, "on time / delayed / cancelled", run-of-the-day, shift handover, event history (Temporal's durable log).
- **Color world:** ledger paper, graphite pencil, ink, signal-lamp red / amber / green, brass, slate board, blueprint blue.
- **Signature:** the **run strip**. Every job carries its last 24 outcomes as a row of small signal ticks, like a station departure history. It replaces status columns, scales to 100+ rows, and shows flapping, which a single status cannot.
- **Rejected defaults:**
  1. Dark sidebar + four KPI cards → same-colour sidebar, one sentence of state ("6 things need you"), and a ledger.
  2. Coloured status pills → a small signal lamp plus plain text. Colour only for state.
  3. Steps table *and* a Gantt that repeat each other → one dispatch diagram where each lane is also the step row.
  4. Tabs for every sub-view → one page, sections in order, with a section index.

## Direction

**Personality:** Precision & Density (with the warmth of paper)
**Foundation:** warm
**Depth:** borders-only (hairlines). The detail drawer is the one raised surface and gets a single hairline, no shadow. It docks beside the content (pushes it) so actions and the timeline are never covered; below 1180px it overlays.

## Tokens

### Spacing
Base: 4px. Scale: 4, 8, 12, 16, 24, 40. Row height 34px. Page gutter 32px. Density: tight inside groups, 40px air between sections.

### Colors
```
--paper:   #F5F3EE   canvas, sidebar (same colour on purpose)
--raised:  #FBFAF7   drawer, popovers (one step up)
--inset:   #ECE9E1   inputs, hover rows (one step down)
--ink:     #1B1F24   primary text, primary button
--ink-2:   #4B515A   secondary text
--pencil:  #7A7F87   tertiary, metadata
--faint:   #A9ACB1   disabled, empty ticks
--rule:    rgba(27,31,36,.14)  hairline
--rule-soft: rgba(27,31,36,.07) row dividers
--lamp-go: #2F7D4F   succeeded / healthy
--lamp-run:#2457C5   running (also the "now" line and selection)
--lamp-hold:#B7791F  late, at risk, waiting for you
--lamp-stop:#B3372E  failed
```
One accent (`--lamp-run`, used for the now line, selection, links). Primary action is ink, not a colour.

### Radius
Scale: 3px (ticks, inputs), 6px (buttons, rows), 10px (drawer). Concentric: drawer 10 = inner 6 + padding 4.

### Typography
Display: Newsreader (headings, 500). Body: Instrument Sans. Data: IBM Plex Mono (names, ids, times). Ratio 1.2 on 13px: 11, 13, 15.5, 18.5, 22, 27. Weight and colour carry hierarchy: label 500/ink-2, value 600/ink, meta 400/pencil. Tabular numbers everywhere.

## Patterns

### Lamp
- 8px circle, colour = state, running lamp pulses (opacity only, 1.6s). Always paired with a word.

### Run strip
- 24 ticks, each 4px wide x 14px tall, 2px gap, radius 1px. Colour = outcome, newest on the right, last tick outlined if still running.

### Ledger row
- 34px, no card, hairline below (`--rule-soft`), hover `--inset`, selected = 2px `--lamp-run` bar on the left.

### Button primary
- 32px high, 12px side padding, 6px radius, 13px/500, background `--ink`, text `--paper`.
### Button secondary
- Same size, 1px `--rule` border, transparent.

### Drawer
- 360px, `--raised`, 1px `--rule`, radius 10px, docks to the right and pushes content (overlay below 1180px).

## Decisions

| Decision | Rationale |
|----------|-----------|
| Light, warm paper, plus a dark theme | Engineers read this for hours; paper reads like a log, not a screen. Dark is a token swap (`:root[data-theme=dark]`, also follows the system setting). |
| Borders-only depth | Dense tool; shadows add weight without information. |
| Serif display face | The only place type carries personality; body and data stay neutral and technical. |
| Run strip instead of status columns | 100+ jobs; shows history at a glance; one column instead of four. |
| One page per entity, no tabs | Fewer clicks, matches the "less is more" rule; a section index does the navigating. |
| Primary action in ink | Keeps colour reserved for state. |

## Dark tokens (added 20 Dec)
```
--paper #15171A  --raised #1C1F23  --inset #23262B
--ink #ECEAE4  --ink-2 #B4B8BE  --pencil #8D939B  --faint #4B4F56
--rule rgba(236,234,228,.17)  --rule-soft rgba(236,234,228,.08)
--lamp-go #4DB07A  --lamp-run #6C97F2  --lamp-hold #DBA645  --lamp-stop #EA6C61  --lamp-idle #6F747B
```
The primary button inverts (light on dark). Same hierarchy, same hairlines, no shadows.

## Added patterns
- Dialog: 460px, `--raised`, lists what an action touches, optional reason. Danger actions use `--lamp-stop` and focus Cancel first.
- States: skeleton rows (loading), a centred title and one line with the next step (empty, error).
- Phone (below 900px): menu drawer, rows become cards (below 700px), drawer becomes a bottom sheet.

## Copy
- Terse and machine-like. Noun phrases and `Key: value`, not sentences. One idea per line.
- Cut filler words; digits for numbers; `10×`, `30 min`, `d` for days where space is tight.
- Page lede: one line, under about 80 characters. Tab and section notes: 1 to 4 words; they show as a tooltip on tabs.
- Dialog text: what changes, then what stays. Say "Irreversible." instead of "This cannot be undone."
