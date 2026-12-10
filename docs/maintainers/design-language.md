# Design language

Copied from OpenSEO (every-app/private-open-seo) at bc69d61b17e9894445cfccedd7fc14d402431b32; keep in
step with it. OpenCRM's own examples and decisions replace OpenSEO's.

How we judge OpenCRM's interface, in words precise enough that two people (or
two agents) looking at the same screenshot reach the same finding. Optic
(`src/client/components/optic/README.md`) says what the parts are; this file
says how to critique a page built from them and what "done" means.

Use it three ways: as the vocabulary for a review ("the stepper has a gulf of
evaluation" rather than "the progress is unclear"), as the checklist before a
page ships, and as the loop in `.agents/skills/design-pass/SKILL.md`.

## Principles

1. **The page is always named.** Every state of a page (first visit, setup,
   loading, error, empty) keeps the page's title row. The nav item you
   clicked must still name the page you are on (object permanence). Setup
   screens render inside the page, never as a floating card in the middle of
   the viewport.
2. **States are designed, not placeholders.** An empty, waiting or failed
   section says what is true, what to do, and puts the action where it will
   live once there is content. Left-aligned, at the content's start
   (`SectionMessage`). No centred icon tile + bold line + grey line + button:
   it reads as a stub, and it pulls the eye to the middle of a blank panel.
3. **One surface per level.** Ground → panel → control. A box inside a card
   inside a panel muddles figure-ground; use spacing and a hairline instead.
4. **Summary before detail.** The two or three numbers that answer "how am I
   doing" come first; the table that proves them comes after.
5. **One primary action per view.** Squint at the page: the one solid accent
   button is the thing to do next. Everything else is secondary or quiet.
6. **Show what is true and what it costs** (trust calibration). What a person
   typed, what was captured from email or calendar, and what enrichment
   filled in look different; an enrichment that a provider charges for says
   so before it runs; a running job shows one progress sign in the place of
   the button that started it.
7. **Same thing, same look** (perceptual uniformity, cognitive stickiness).
   One brand lockup, one card frame for every page outside the app, one
   message pattern, one first-run shape per kind of page.

## Vocabulary

Each term is followed by what it means here and how to check it. "Touch" terms
are listed because they come up; most translate to pointer and keyboard on a
desktop web app.

### Perception and attention

| Term                           | Here                                                                       | Check                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Figure-ground                  | Text and controls stand clearly off their surface; surfaces off the ground | Squint: can you tell panel from ground, control from panel? Count nested surfaces (max 3) |
| Visual weight                  | Size, contrast and fill decide what is seen first                          | The heaviest element is the primary action or the key number, never a decoration          |
| Salience / attentional capture | Colour and motion pull the eye                                             | Accent and red appear only on the thing to act on or the exception                        |
| Visual rhythm                  | Repeating spacing makes a page scannable                                   | Gaps come from the 4px scale; panel gaps all 16, panel padding all 20                     |
| Perceptual uniformity          | Equal steps look equal (ink levels, colours, sizes)                        | Secondary and tertiary text are distinguishable; status colours have equal lightness      |
| Change blindness               | A change the eye misses                                                    | Updated numbers or rows briefly mark themselves; nothing important changes off-screen     |
| Inattentional blindness        | A message where nobody looks                                               | Errors sit next to what failed, not in a banner far away                                  |

### Typography and geometry

| Term                           | Here                                                                | Check                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Tabular figures                | Digits of equal width in columns and counters                       | Numbers in a column line up; a changing value does not jitter (`tabular-nums`)                                 |
| Baseline alignment             | Text side by side shares a baseline                                 | A number and its unit, a label and its value, sit on one line                                                  |
| Kerning                        | Spacing between letter pairs                                        | Domains read as domains: "dailypour.example", never "dailypourexample" (see the full-stop face in `optic.css`) |
| Optical alignment              | Aligned to the eye, not the box                                     | Icons with text are centred on the cap height; a play or arrow icon is nudged to look centred                  |
| Optical centering              | A centred block looks centred                                       | Vertically centred content sits slightly above the true middle                                                 |
| Optical size / glyph overshoot | Round letters dip past the baseline; small text needs more tracking | Small caps-like labels are not tracked tight; 24px titles use -0.02em, 13px body 0                             |
| Dynamic type size              | Text grows with the user's settings                                 | Zoom to 200%: nothing clips, nothing overlaps                                                                  |

### Navigation and information

| Term                   | Here                                       | Check                                                                                                        |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Information scent      | Labels predict what is behind them         | Each nav label, button and link says where it goes or what it does                                           |
| Information foraging   | People follow the strongest scent          | The first screen of each area shows what it will hold once used (an empty list says how records get into it) |
| Progressive disclosure | Advanced options one step away             | At most two levels; the common path needs none of them                                                       |
| Faceted navigation     | Filters on independent dimensions          | Filters combine, show counts, and live in the URL                                                            |
| Semantic distance      | How far a word is from what the user means | Product words ("list", "stage", "view") are introduced before they are used alone                            |

### Interaction and cognition

| Term                                                                 | Here                                                                                    | Check                                                                                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Affordance                                                           | It looks like what it does                                                              | Clickable rows show a hover and a chevron; static rows don't pretend                          |
| Natural mapping                                                      | Layout matches meaning                                                                  | Stages run left to right in their order; a bar's length matches its value                     |
| Gulf of execution                                                    | How hard it is to find how to act                                                       | The next step is a visible button, not a hidden menu                                          |
| Gulf of evaluation                                                   | How hard it is to tell what happened                                                    | After any action, the screen shows its result or progress within 100 ms                       |
| Direct manipulation                                                  | Act on the object itself                                                                | Edit a value where it is shown; drag what is draggable                                        |
| Mode errors                                                          | Acting in the wrong mode                                                                | A mode (selection, editing) is visibly on, and Escape leaves it                               |
| Premature commitment                                                 | Forced to decide before you can know                                                    | A new record asks for the minimum; everything else is filled in on its sheet                  |
| Cognitive offloading                                                 | The interface remembers so you don't                                                    | Recent records in the switcher, prefilled company from the email domain                       |
| Cognitive stickiness                                                 | Habits carried between pages                                                            | The same control behaves the same way on every page                                           |
| Fitts's law                                                          | Big, near targets are fast                                                              | Primary buttons ≥32px tall; click areas extend past small icons (24px minimum, 44px on touch) |
| Steering law                                                         | Narrow paths are slow                                                                   | Menus and submenus don't close when the pointer cuts a corner                                 |
| Hover intent / hysteresis                                            | Don't react to a pointer passing through                                                | Tooltips and hover cards wait ~300 ms and stay while the pointer heads to them                |
| Touch tolerance                                                      | Hit areas larger than the visual                                                        | On phones, rows and chips have 44px targets                                                   |
| Input buffering                                                      | Keystrokes typed during a transition aren't lost                                        | Type into the search right after the page opens; nothing is dropped                           |
| Gesture disambiguation, pointer capture, pointer cancellation        | Telling a click from a drag; keeping a drag when the pointer leaves; aborting on cancel | Range sliders and drag handles keep tracking outside their box and revert on Escape           |
| Haptic feedback, inertial scrolling, rubber-banding, scroll snapping | Native touch physics                                                                    | Mostly not ours: never fight the browser's scroll; snap only carousels                        |

### Motion and responsiveness

| Term                                                  | Here                                               | Check                                                                                             |
| ----------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Perceived latency                                     | How fast it feels                                  | Feedback < 100 ms; > 1 s shows progress; > 10 s shows what is happening and allows leaving        |
| Frame interval stability                              | No dropped frames                                  | Scrolling a 500-row table and opening menus stay smooth                                           |
| Spring / interruptible animation, velocity continuity | Motion that can be reversed mid-way without a jump | Only transform and opacity animate; under 200 ms for UI; reduced motion turns movement into fades |
| Object permanence / spatial continuity                | Things don't vanish or teleport                    | A panel that opens grows from its trigger; a page keeps its title through loading                 |
| Optimistic updates                                    | Show success before the server confirms            | Only for cheap, reversible actions (rename, tag); roll back visibly on failure                    |
| Progressive rendering                                 | Show what is ready                                 | Sections fill in as their data lands; no full-page spinner when part is ready                     |

### State and reliability

| Term                                           | Here                                                | Check                                                                         |
| ---------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| State persistence / restoration                | Settings and place survive reloads                  | Filters, sort, tab and step live in the URL                                   |
| Scroll anchoring / scroll restoration          | Content doesn't jump; Back returns to the same spot | Loading rows above doesn't move what you are reading                          |
| Focus management                               | Focus goes somewhere sensible                       | Dialogs trap focus and return it; a failed form focuses the first error       |
| Task resumption latency                        | Time to pick up where you left off                  | A running import or enrichment is found again after leaving the page          |
| Idempotency / race conditions                  | Double clicks and fast typing are safe              | Double-submit saves once; the last search typed wins                          |
| Eventual consistency                           | Data that settles later                             | Say "updating" rather than showing stale numbers as final                     |
| Finite state machines                          | Every state is named and drawn                      | List each component's states before designing it (see the matrix below)       |
| Graceful degradation / progressive enhancement | Works without the extras                            | A missing API key or blocked site shows a reason and a next step, not a blank |
| Local-first / offline-first                    | Works without the network                           | Not a goal for OpenCRM; do show a clear message when offline                  |

### Accessibility and AI

| Term                              | Here                                       | Check                                                        |
| --------------------------------- | ------------------------------------------ | ------------------------------------------------------------ |
| Situationally induced impairments | Glare, one hand, a small screen            | Body text reaches WCAG 4.5:1; the page works at 390 px wide  |
| Mixed-initiative interaction      | The user and the AI each lead at times     | AI suggestions are offered, never applied silently           |
| Adjustable autonomy               | The user sets how much the AI does         | Agents' scheduled actions are visible and can be paused      |
| Trust calibration                 | People trust the AI as much as it deserves | AI output is labelled, cites its sources, and shows its cost |

## States to draw for every page

First visit or not set up · loading · partial · error per section · deals on
and off · populated (typical, very long text, one row,
hundreds) · filtered and filtered to nothing · hover, focus, selected · every
menu, dialog and toast. Widths 1280 and 390 (add 1920 for tables and 640 for
a laptop at 200% zoom), dark and light.

## Measurable rules

- Text contrast: body ≥ 4.5:1 (WCAG AA), hints ≥ 3:1; text never in `--o-ink-4`.
- Type scale only: 12, 13, 15, 20, 24. Weights 400, 500, 600.
- Spacing from the 4px scale; gutter 24, panel gap 16, panel padding 20.
- Radii concentric: an inner radius is the outer radius minus the inset.
- One solid accent button per view.
- Targets ≥ 24px on desktop, 44px on touch; inputs ≥ 16px font on touch.
- Numbers in tables and counters use tabular figures and right-align.
- Focus rings visible on every control, 2px, offset 2px, never covered.
- UI motion ≤ 200 ms, transform and opacity only, off under reduced motion.
- Nothing overflows its panel at 390 px; long text truncates with a title.
- Nothing moves once the page has painted: cumulative layout shift while data
  loads stays under 0.01.

`.agents/skills/design-pass/scripts/check.mjs` measures the overflow, primary, text edge, layout
shift and focus rules on every page in a shot set; run it before calling a
screen done.

## Decisions on record

From OpenSEO, where they apply to OpenCRM too:

- **Full stop on its own face** (2026-12-08). Instrument Sans kerns "e." and
  "o." so tightly that every domain read as one word. A separate `@font-face`
  for U+002E breaks the kerning run at the full stop only; other pairs keep
  their kerning.
- **Inline messages** (2026-12-08). `SectionMessage` is left-aligned with the
  icon on the title's line. Dashboard cards size to their message instead of
  centring it in a tall empty card.
- **One text edge per panel** (2026-12-08). `--o-lead-ic` (20px) and
  `--o-lead-gap` (12px) set every leading-icon row: panel heads, messages,
  first-run messages and start steps. Text starts at
  pad + 32 in every panel.
- **One first-run shape** (2026-12-08). A page's first visit is a full-width
  panel with `SectionMessage size="page"`: inline 20px icon, 15px title,
  body and full-height actions on the text edge, an optional preview or
  steps row under a hairline. Dashboard cards keep the compact message.
- **One primary per view on the dashboard** (2026-12-08). Card actions are
  secondary; the accent is reserved for the page's next step.
- **The frame hangs from the top** (2026-12-08). Sign-in and onboarding are
  not centred vertically, so the lockup stays put between screens.
- **Touch tolerance** (2026-12-08). On coarse pointers every `.o-btn` has a
  44px hit area (`::after`) without changing the layout; inputs are 16px.
- **Actions on the title line** (2026-12-08). A page head's actions sit on
  the title's 32px line on every page, with or without a description, so they
  don't jump between pages.
- **A skeleton is the thing it stands for** (2026-12-08). A list's loading
  state is the same grid with ghost cells (same header, tracks, row height,
  hidden columns), and a page's title row keeps its loaded height. `DataGrid`
  measures its width before the first paint, so phones never paint desktop
  columns.
- **Start panels share the edge** (2026-12-08). Start panel heads always
  have an icon, and heads, tiles and logo rows all use the lead box, so
  text starts at pad + 32 as in every other panel. Paired panels size to
  their content.
- **Headers a step below data** (2026-12-08). Column headers are `--o-ink-3`;
  cells keep `--o-ink` and `--o-ink-2`.
- **The rules live in components** (2026-12-08). A pattern that every page
  repeats becomes an Optic component or prop, so new screens get it by
  default: `StartSteps` for a first run's steps, `DataGrid` `loading` for a
  table's skeleton, `SectionMessage` `tone="ok"` for a done state. The
  measurable rules are checked by `check.mjs`, so a full design pass is an
  occasional audit, not a step in every change.
- **Wait for what decides the layout** (2026-12-08). When a query decides
  whether a panel exists (Deals, which a workspace can turn off), the page waits for it or the section holds its place, rather
  than reflowing when it lands.
- **Touch hit areas don't widen tables** (2026-12-08). A table clips its
  horizontal overflow on touch screens, so a row's last button's 44px hit area
  can't push the page sideways.
- **The font is preloaded** (2026-12-08). The page body renders on the
  client, so without a preload the browser asks for Instrument Sans only once
  text is on screen, paints the fallback and rewraps every line when it swaps.
  The root route preloads the latin file.
- **A ghost has the shape of what replaces it** (2026-12-08). A list that
  usually starts empty (connected mailboxes, a record's lists) loads as `GhostMessage`,
  the empty message's shape, not a table row. A switch loads as a switch-sized
  ghost, and a section never renders nothing while it loads.
- **Empty lists on phones move once** (2026-12-08). While a list loads, its
  page head shows its actions, as for a list with rows; when it turns out empty
  the start panel holds the one primary and the head drops them, so on phones
  the page moves up once. Accepted: lists with rows are the common case.
  `check.mjs` reports it as a warning.

OpenCRM's own:

- **Same finish as OpenSEO** (2026-12-08, Ben). OpenCRM wears Optic
  unchanged: the same rules, glass, type and accent. It keeps its own name
  and its tree mark.
- **Record tables stay on TanStack, measured like DataGrid** (2026-12-08).
  Contacts, Companies, Deals and lists need column visibility (saved views,
  Columns), sort, Shift-click ranges and paging, which DataGrid doesn't carry.
  They use DataGrid's classes and row height. Every other table is DataGrid.
- **A board card is a flat face** (2026-12-08). Stage columns are flat
  panels; cards inside them are the flat raised face, with no blur of their
  own at rest.
  With 100 cards, scrolling and dragging run at a 17 ms median frame (headless
  Chromium; 95th percentile 17 to 33 ms).
- **Destructive actions sit behind ⋯** (2026-12-08). Delete, remove,
  disconnect and rotate open `ConfirmAction`, whose title names the thing
  ("Delete Founders?", "Remove shop.example?"). No inline two-step buttons.
- **Archived is a tag; normal states are text** (2026-12-08). A list stage,
  a source or a mailbox's health is text or an `o-ws-status` dot. Only a state
  someone must notice (archived, due) gets a tag or warn text.
- **The quick switcher is a glass dialog** (2026-12-08). OpenSEO has no
  palette, so ⌘K is the dialog surface with a search field and the popup's
  items, pinned near the top so it doesn't move as matches arrive.
- **Layout-deciding queries wait** (2026-12-08). What decides where things
  sit loads before the first paint: a record sheet waits for its lists and
  website activity, an open list for the list (its title, description and
  stage bar), the Overview for the workspace and the lists. The rest fills
  in place.
- **A first run has one New** (2026-12-08). While the first-run message
  shows New and Import CSV, the page head drops its New. In an empty list
  the head keeps New, and "Add from Contacts" is secondary.
- **Rails scroll, truncated text clips** (2026-12-08). A stage bar or a board
  wider than the page scrolls sideways inside itself, and a long name in a
  sheet's head ends in an ellipsis. `check.mjs` counts the rail or the
  clipped line as the box that has to fit, outside a panel too.
- **Record tables show the columns that fit** (2026-12-08). At every width a
  record table with its default columns keeps the selection column, the column
  that can't be hidden, then the columns by `rank` (1 first, unranked last)
  while they fit the panel, and drops the rest (`useFitColumns`). Below 640 px
  of panel only ranks 1 and 2 are candidates, and they squeeze rather than
  scroll. A list keeps its stage first. Columns are sized by content: a date,
  count, amount or owner is `fixed` at its width; text grows. Once the person
  picks columns (the `hide` param is set), every column they chose shows, and
  a table wider than its panel scrolls with an edge fade (`useScrollEdges`).
  Columns lists a dropped column unticked; ticking it keeps what was showing.
- **Board stages share the width** (2026-12-08). Stage columns are flat
  panels 16 px apart that flex with a 180 px minimum, so four or five stages
  fit a 1280 px screen; more scroll sideways with the same edge fade. On a
  phone each stage is 260 px. A stage's name and its cards' text start 20 px
  in, the panels' text edge. Cards are flat faces with a hairline; only a
  card being dragged lifts, in Optic's frost (the menus' tint and blur, a lit
  rim, an outline and a shadow), so the cards under it blur instead of
  showing through. The stage it leaves rises above the others, so the card
  stays whole as it crosses into the next stage.
- **The page is a canvas; panels are flat** (2026-12-09, from OpenSEO). On
  desktop the page is a rounded canvas inset from the sidebar's ground
  (`o-canvas` on `SidebarInset`); on a phone it fills the screen. Panels,
  board stages and cards have no blur, sheen or cast shadow. Glass stays on
  what floats or is chosen: menus, dialogs, the record sheet, the search bar,
  the selected tab or segment. The current sidebar row is a flat fill.
- **Nothing refracts; dark panels lift** (2026-12-09, from OpenSEO #1468).
  Menus, selects, the selection bar, the record sheet, the fields sheet and
  a dragged board card share one frost: one blur and one tint from edge to
  edge, a lit rim, a crisp outline and a shadow. Dialogs (the quick switcher
  included) keep their thick glass, as OpenSEO's. Dark panels are `#23282d`
  on the `#151a1f` canvas with a lit top edge and a soft shadow. Every stage
  and trend colour was re-checked against the lifted panel and keeps 3:1.
  The dropped and unqualified grey is `muted-foreground/60` in both themes:
  Optic's ink-2 at 60%, 3.2:1 on white and 3.5:1 on `#23282d`, the lowest
  step that reaches 3:1. A step lighter in dark (`/70`) sits too close to
  done green beside it (ΔE 14, under the validator's floor of 15).
- **Chart series keep distinct hues** (2026-12-09, Carter and Ben, from
  OpenSEO). The Overview's trend is blue and orange (`--chart-1`,
  `--chart-2`). The open deal stages are blue, orange, violet and amber, in
  that fixed order; the palette's teal is left out because it reads as the
  green of won and done. A stage has one colour everywhere, on the pipeline
  chart and on the stage dots in tables, sheets and filters
  (`STAGE_COLOR`); closed stages show the outcome (won green, lost red,
  unqualified grey). A list's stages on the Overview follow the same rule
  (`OPEN_STAGE_COLORS`): open stages take the four hues in order and a
  fifth starts them again, so neighbours always differ and the names under
  the bar tell repeats apart; done is the won green, dropped the unqualified
  grey. Done green (`--stage-done`) is its own token, darker than
  `--success` in light and lighter in dark, so it stays apart from an orange
  or amber stage beside it for colour-blind readers. Light theme's amber is
  a step darker than the palette's so it reaches 3:1 on a white panel; same
  hue. Every stage colour is at least 3:1 on the panel and passes the
  dataviz validator beside its neighbours in both themes. Shading a list's
  open stages in one blue (main's way) is the alternative left to Ben.
- **The title names the view; heads flush with the panels** (2026-12-09,
  from OpenSEO #1471). Each page's title is its sidebar row's words (a list
  page is the list's name, in table and board). The CRM has no switcher: one
  workspace per deploy. The page head, a list's stage tabs, the Overview's
  scope and the Settings tabs sit flush with the panels' outer edges, at the
  full content width; Due and Table / Board end on the right edge. Text
  inside panels stays on the pad.
- **Removing from a list or a deal asks first** (2026-12-08). Both sit behind
  the row's ⋯ and open `ConfirmAction` naming the list or the person. No row
  has an inline ×.
- **A record that's gone is not an error** (2026-12-08). A sheet whose record
  isn't found says "Contact not found" in a neutral message, flush in the
  sheet. Other load failures keep the error with Try again.
