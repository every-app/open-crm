---
name: design-pass
description: Iterate on the design of one page, one workflow (onboarding, a first run, importing) or the whole app with screenshots, measurements and an independent critic, until it looks professionally designed and consistent with OpenSEO. Use when asked to improve how a page looks or feels, polish a flow, do a design pass or design review, fix "lazy" empty states, or check a UI change against the design language.
metadata:
  internal: true
---

# Design pass

Copied from OpenSEO (every-app/private-open-seo) at bc69d61b17e9894445cfccedd7fc14d402431b32 and
adapted to OpenCRM; keep in step with it.

The loop is: shoot every state, look, measure, fix at the system level, shoot again, get an
independent critique, log it. Judge with the vocabulary and rules in
`docs/maintainers/design-language.md`; Optic (`src/client/components/optic/README.md`) says what
the parts are. Read both before the first round.

Most rules are already in the components (`SectionMessage size="page"`, `StartSteps`, `DataGrid`
`loading`, `SelectionDock`, the lead tokens) and the measurable ones are checked by a script. For
one new or changed screen, build it from those parts and run the check (step 3); that is usually
enough. Run the whole loop for an audit of a page, a workflow or the app.

A pass has a **scope**: a page (`/contacts`), a workflow (import → list → board) or the app. Name
it, and name the one job a person comes to it for. Everything below is per scope.

## 0. Run the app with made-up data

- `VITE_SHOW_DEVTOOLS=false pnpm dev --port 3281`: `everyapp dev` with a local gateway, a seeded
  dev owner and a local D1, at `http://crm.localhost:3281`. The devtools hold a request open, so
  without the flag no page ever goes idle and every shot times out.
- Seed it: `pnpm db:seed:local`, then the design pass's extra rows (long names, a bare contact,
  forty companies, captured email, a meeting, website visits):
  `sed '/^[[:space:]]*--/d' .agents/skills/design-pass/seed-design.sql | pnpm everyapp db query --local --file -`.
- Other workspace states (empty, the owner's first visit, deals off, a 100-card board) are blocks in
  `.agents/skills/design-pass/states.sql`; it says how to run one. Reseed afterwards.
- Every script talks to the local dev server only. Never point one at a deployed CRM and never
  screenshot real customer data. Seed names are fake; a layout that mishandles them is still a
  bug, the fake text is not.

## 1. List the states, then write a shot set

Draw the state matrix from the design language for the scope: first visit, loading, partial,
error per section, populated (typical, long text, one row, hundreds), filtered to nothing, open
menus, sheets and dialogs. Then put them in `.agents/skills/design-pass/scripts/sets/<scope>.mjs`:

```js
export default [
  { name: "contacts-filters", path: "/contacts",
    run: async (page) => { /* click, type, open the menu: get the state on screen */ } },
];
```

Existing sets: `survey` (every page, sheet, menu and dialog once, populated), `empty`,
`onboarding` and `deals-off` (each after its block in `states.sql`). Extend a set rather than
shooting by hand, so the next round repeats it.

## 2. Shoot, sheet, look

```bash
node .agents/skills/design-pass/scripts/shoot.mjs --set .agents/skills/design-pass/scripts/sets/<scope>.mjs \
  --out ~/.cache/open-crm-design/<round>   # 1280 and 390, dark and light by default
node .agents/skills/design-pass/scripts/sheet.mjs --dir ~/.cache/open-crm-design/<round> --match "-1280-dark" --cols 3 --out sheet.png
node .agents/skills/design-pass/scripts/sheet.mjs --before r0/x.png --after r3/x.png --out pair.png
```

Phone widths shoot as a touch phone (coarse pointer), so touch-only rules show. Shots wait for
skeletons to clear; a shot that still shows a skeleton is a loading state, not the design. Look
at the sheet for consistency between pages, then open single shots at full size for detail.

## 3. Critique in the design language's words

One finding per problem: the files, what is wrong **measured** (px, contrast, count), the
principle or term it breaks, and the fix. "The stage board has a gulf of evaluation: five
columns, no counts" beats "the board is unclear". Run the check first; it measures the rules a
screenshot can't prove (sideways scroll, overflow past a panel, more than one primary, text off
the shared edge, layout shift while loading, Tab stops without a ring) and exits non-zero on a
failure:

```bash
node .agents/skills/design-pass/scripts/check.mjs --set .agents/skills/design-pass/scripts/sets/<scope>.mjs --focus \
  [--widths 390,640,1280,1920] [--only name]
```

The edge and panel rules read Optic's classes (`.o-panel`, `.o-sec-msg`), so they only mean
something on pages built from Optic.

Then measure what it doesn't cover instead of eyeballing:

```bash
node .agents/skills/design-pass/scripts/probe.mjs --url <url> --width 390 --overflow          # anything past its panel
node .agents/skills/design-pass/scripts/probe.mjs --url <url> --eval "<js returning JSON>"      # x offsets, sizes, styles
node .agents/skills/design-pass/scripts/zoom.mjs --url <url> --selector ".o-panel" --out z.png  # 3x crop for 1–2px detail
node .agents/skills/design-pass/scripts/zoom.mjs ... --css ".x{gap:8px}" --out b.png            # quick A/B before editing
node .agents/skills/design-pass/scripts/film.mjs --url <url> --every 100 --for 3000 --out film   # frames while it loads
```

Check every round, both themes:

- **The page is named** in every state, including first run and errors.
- **One primary action** per view. Squint: the single solid accent button is the next step.
- **One text edge per panel.** Rows with a leading icon use `--o-lead-ic` + `--o-lead-gap`, so
  titles, messages and steps start at pad + 32. Measure it with probe.
- **States are designed.** First-run pages use `SectionMessage size="page"`; sections use the
  compact message. Never the centred icon tile + bold line + grey line + button.
- **Salience is earned.** Accent, green and red mark only something to act on or a real change.
  Chart series keep distinct high-contrast hues, never a one-hue ramp, even for ordered data;
  check contrast with the `dataviz` skill's validator.
  A record's normal state (a source, a stage) is text, not a pill.
- **Phones**: nothing past its panel (`--overflow`), search on its own line, long names truncate,
  the board scrolls sideways inside its panel and the page doesn't.
- **Nothing moves when data lands.** `check.mjs` reports layout shift with what moved and by how
  much; `film.mjs` shows how. A table's skeleton is `DataGrid` with `loading`; a section that may
  appear holds its place.
- **It still works**: drag a card between stages on the board, select rows with the keyboard
  (Space, Shift+click a range), open a record with Enter, and close sheets with Escape.
- **Copy**: information scent (labels say where they go), no text that refers to something not on
  screen, orphans fixed with `text-wrap: pretty` (`balance` for two-line small print).

## 4. Fix at the lowest level that fixes every instance

Order: a token (`optic.css` `:root`), then a shared component (`SectionMessage`, `StartSteps`,
`DataGrid`, `Panel`, `btnClass`), then the area stylesheet (`src/client/styles/optic/crm.css`),
then the page. When two pages hand-build the same thing, move it into Optic and document it in
its README, so the next screen gets it for free. Typecheck while editing
(`pnpm exec tsc --noEmit`).

Gotchas met before:

- `light-dark()` takes colours only. For a shadow or layout difference per theme, select on
  `[data-theme="openseo"]` (light) / `[data-theme="openseo-dark"]`, or put `light-dark()` on the
  colour inside the shadow.
- A flex child that should shrink needs `min-width: 0` on every level, down to the text that
  truncates.
- Before "fixing" odd data, check whether the seed caused it. Note it instead.
- Copy changes are product decisions: make them, and list them for the owner to approve.
- A shot set's `run` is called with the page and `{ width, theme }`; wrap helpers
  (`(page) => fn(page)`) so the second argument doesn't land in a parameter with a default.
- An absolutely positioned pseudo-element (the 44px touch hit area) still counts as scrollable
  overflow. `findOverflow` misses pseudo-elements; the page-scroll line in `check.mjs` catches it.
- On phones the sidebar is a drawer and the toolbar's Views, Sort and Columns live in "View
  options": open them (`Toggle sidebar`, `View options`) before shooting their menus.
- A critic working from shots taken mid-load reviews skeletons. Shots wait for `.o-skeleton`,
  `.o-ghost` and `[aria-busy]` to clear; still check the timestamps before handing a folder over.

## 5. Reshoot, compare, repeat

Shoot the same set into the next round's folder, build before/after pairs, and look again. A
round ends when the shots show nothing a careful designer would flag at 1280 and 390 in both
themes.

## 6. Get an independent critic

After a round that changed a lot, start a fresh agent (not one that saw your reasoning) with only:
the design language, the round's shot folder, the previous critique, and the log's last round. Ask
for a table of the previous findings (fixed / partly / not fixed with evidence), at most 15 new
ranked findings with measurements and fixes, and up to five things to keep. It writes
`critique/r<N>.md` and edits no code. Act on it, then verify each fix in the next shots. Disagree
in the log when a finding is wrong (seed artefact, a rule that doesn't apply).

## 7. Log every round

Append to the pass's log (`~/.cache/open-crm-design/LOG.md` or next to the shots): per round, what
changed, the principle behind it, and the commit. Commit once per round with a message that names
the changes. Add a line to "Decisions on record" in the design language when a round settles a
pattern others must follow.

## 8. Hand over

- A draft PR, never merged without the design owner's sign-off. The body lists, per page, what
  changed for users, and the copy changes to approve.
- A review page: before beside after at 1280 dark (and 390 where the phone changed), at most three
  bullets each, then what was not checked.
- `pnpm types:check`, `pnpm lint`, `pnpm knip`, prettier on changed files, and one scoped test run
  for files with tests.
