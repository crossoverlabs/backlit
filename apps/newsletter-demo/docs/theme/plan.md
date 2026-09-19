# Theme plan for the newsletter demo

Status: the design is approved. The build has not started.
Date: 2026-09-18.

## 1. Goal

The newsletter demo is not data dense. The default Backlit look is made for dense data, so it does not fit this application. The goal is a theme that is clean, cohesive, and polished, and that obeys the approved mockups.

## 2. The design is the source of truth

Virk approved the mockups on 2026-09-18. The build must obey them. Do not make a new design, and do not estimate a value that the mockups give.

- Canvas: https://claude.ai/artifact/WATPUkQ9jhTv8FZokQ79cm ("Raven fresh direction"). The canvas is private to Virk.
- Source files of each mockup: `docs/theme/mockups/`. Each `.dc.html` file holds the full markup of one screen with each value inline (colour, size, padding, radius, weight). Read the file of a screen before you build that screen.

| Mockup file | Screen | Application route |
| --- | --- | --- |
| `Main.dc.html` | Newsletters list | `/newsletters/list` |
| `Report.dc.html` | Report of a sent newsletter | `/newsletters/show/:id` |
| `Editor.dc.html` | Draft editor | `/newsletters/edit/:id` |
| `Subscribers.dc.html` | Subscribers list | `/subscribers/list` |
| `Drawer.dc.html` | Subscriber drawer (edit and create) | `/subscribers/edit/:id`, `/subscribers/create` |
| `SettingsNewsletter.dc.html` | Newsletter settings | `/newsletter_settings/edit` |
| `SettingsSender.dc.html` | Sender settings | `/sender_settings/edit` |
| `SettingsTeam.dc.html` | Team addresses settings | `/team_settings/edit` |
| `SettingsConfirmation.dc.html` | Confirmation email settings | `/confirmation_settings/edit` |

There is no mockup of the dashboard and no mockup of the dark mode. See phase 5.

## 3. The design system of the mockups

### Colours (light mode)

| Role | Value |
| --- | --- |
| Page and sidebar | `#F7F6F3` |
| Card, drawer, active navigation entry | `#FFFFFF` |
| Field fill | `#FBFAF8` |
| Border of a card, a field, and a secondary button | `#E8E5DE` |
| Hairline between rows | `#EFECE6` |
| Text | `#1F1D1A` |
| Secondary text | `#6B675F` |
| Small labels (12 px) | `#7A756C` |
| Icon of low weight, chevron | `#A8A297` |
| Primary button | fill `#1F1D1A`, text `#FFFFFF` |
| Accent (logo orange) | `#E8590C` for the active navigation icon; `#D9480F` for a link and for hover |
| Accent tint (link bars) | `#FCEBE2` |
| Success | `#2F7D57` |
| Danger | `#B4412F` |
| Warning (draft) | text `#8A6110`, dot `#C98A14` |
| Neutral status | text `#6B675F`, dot `#A8A297` |
| Overlay behind the drawer | `rgba(31, 29, 26, 0.36)` |

Rules:

- The greys are warm. The status colours are muted and have the same warmth. Do not mix them with a vivid scale.
- The accent is for the active navigation icon, a link, and the link bars only. The primary button uses the text colour.

### Type

- Display font: Newsreader (serif), weight 400. Use it for the page title, the newsletter subject in a list row, the draft title, the large numbers, the drawer title, and the headings in an email preview.
- Text font: Geist, weights 400, 500, 600. Use it for all other text.
- Code font: a mono font for the markdown source only.

| Element | Size / line height | Weight |
| --- | --- | --- |
| Page title | 44 / 48 px, letter spacing -0.02em | 400 serif |
| Drawer title | 30 / 36 px | 400 serif |
| Draft card title | 26 / 32 px | 400 serif |
| Stat number | 40 / 44 px | 400 serif |
| List row subject | 20 / 28 px | 400 serif |
| Page description | 16 / 24 px | 400 |
| Section heading ("Delivery", "Top links") | 16 px | 600 |
| Body, controls, table cell | 14 px | 400 to 600 |
| Field label | 14 px | 600 |
| Status, date, note, text above the title | 13 px | 500 |
| Table header, group label, field hint in the editor | 12 px | 500 |

### Sizes and space

| Element | Value |
| --- | --- |
| Sidebar | 248 px wide, padding 24 px 16 px |
| Navigation entry | 40 px high, radius 10 px, icon 18 px with a 1.75 stroke |
| Active navigation entry | white fill, 1 px ring `#E8E5DE`, orange icon |
| Content column | 840 px, centred. The editor uses the full width with 48 px of padding |
| Top padding of a page | 64 px (40 px on a page with a back link) |
| Space between blocks | 36 px |
| Space between a heading and its card | 14 to 16 px |
| Control (button, input, search) | 44 px high, radius 12 px |
| Card | radius 16 px, 1 px border, no shadow |
| Card padding | 24 px 28 px (lists and stats), 32 px (forms) |
| List row | min 84 px, padding 16 px 28 px |
| Table row | 68 px; header 44 px; inline padding 28 px |
| Tabs | 44 px high, gap 28 px, 2 px line in the text colour |
| Status | a 7 px dot and a word. No fill |
| Form field | label above input, gap 8 px; fields 24 px apart; max width 520 px |
| Drawer | 480 px wide, 12 px from the window edges, radius 20 px, the only shadow |

## 4. State of the working tree

These changes are in the working tree and are not committed.

| File | Content | Action |
| --- | --- | --- |
| `src/client/theme.css` | An older theme ("paper") from a rejected attempt | Replace it fully in phase 1. Do not reuse its rules without a check against the mockups |
| `package.json`, `pnpm-lock.yaml` | `@fontsource-variable/newsreader` is added | Keep. Add the Geist package in phase 1 |
| `packages/ui/src/elements/shell.tsx` | `bl-shell-content` class, `--bl-content-max-width`, `--bl-content-padding` | Keep |
| `packages/ui/src/elements/page_header.tsx` | `bl-page-header` class | Keep |
| `packages/ui/src/blocks/section_block.tsx` | `bl-section`, `bl-section-header`, `bl-section-title`, `bl-section-description` | Keep |
| `packages/ui/src/blocks/item_list_block.tsx` | `bl-list`, `bl-list-item`, `bl-list-title`, `bl-list-description` | Keep |
| `packages/ui/src/blocks/block_actions.tsx` | `bl-action` on a link with the look of a button | Keep. See decision D8 |
| `src/resources/newsletters.ts` | The list uses `list()` and not `table()`; the report has the subject as its section title | Keep |
| `src/resources/subscribers.ts` | The section has the title, the filters, and the actions | Keep |
| `index.html` (`data-theme="taupe"`), `src/client/taupe.css` | Not from this work | Virk decides |

The `ui` typecheck and the demo typecheck passed after these changes. The `ui` tests were not run.

## 5. Decisions that Virk must make before the related phase

| Id | Question | Options |
| --- | --- | --- |
| D1 | Editor structure. The mockup has the subject as a large serif title field in one card with the body, and the email preview as a separate card. Backlit has the subject and the preview text in a "Basic details" panel, and the preview is a part of the markdown field | (a) Theme only: keep the two panels, make the subject input large with a rule on that field. (b) Change the view and the field so that the structure obeys the mockup |
| D2 | Text above the page title ("Backlit - Weekly", "Settings"). A section has a description below the title only | (a) Remove it from the design. (b) Add an overline to the section block |
| D3 | Team addresses. The repeater shows "Row 1", a "Remove" text button, and a label for each row. The mockup has one label and one icon button for each row | (a) Keep the repeater and style it. (b) Add a compact variant to the repeater block |
| D4 | Drawer. The mockup has a status line, a serif title, a second line, and a footer with "Cancel" and the save button. Backlit has a plain title and the save button in the form body | (a) Theme only. (b) Change the drawer |
| D5 | `charts.categoryBar()` has no `setColor`. The delivery bar cannot show "Sent" in the text colour and "Bounced" in red | Add `setColor` to the category bar, or accept the series order |
| D6 | The list row of the mockup has a chevron. The list block has none | Add it to the block, or remove it from the design |
| D7 | Dark mode | Draw the dark mockups first (phase 5), or make the theme light only |
| D8 | Design system gaps: `buttonVariants()` gives no `cn-*` class, and `InputGroup` has no `cn-*` class on its root | Add the classes to the design system, or keep `bl-action` and the `[data-slot='input-group']` selector |
| D9 | `packages/ui/src/primitives/field_value.tsx:112` has a fixed `text-blue-700` for a link | Change it to a token, or leave it |

## 6. Work plan

Work on one phase at a time. At the end of each phase, compare each changed page with its mockup at a 1440 px window, and report the differences that remain. Do not start the next phase before Virk agrees.

### Phase 1: foundation

1. Add `@fontsource-variable/geist` to the demo application. Use the mono font that the design system loads for the markdown source.
2. Replace `src/client/theme.css` fully. Write the tokens from section 3: surfaces, borders, text, primary, accent, status colours, chart colours, `--font-sans` (Geist), a `--font-display` variable (Newsreader), `--font-mono` (the text font, so that a number is not mono), `--radius`, `--bl-content-max-width: 52.5rem` plus the padding.
3. Do not set `--font-heading` to the serif. A small card title must stay in the text font.
4. Shell: the page and the sidebar have one colour, the sidebar has no border, the page header has no border and is on the content column.
5. Sidebar: entry size, the active entry (white fill, ring, orange icon), the group label.

### Phase 2: components in CSS

Use the `cn-*` classes of the design system and the `bl-*` classes of `ui`. The taupe theme in the design system shows the method.

| Mockup element | Selector |
| --- | --- |
| White card | `.cn-card` flat and transparent; `.cn-card-content` is the card (fill, border, radius 16 px) |
| Heading above a card | `.cn-card-header`, `.cn-card-title` (16 px, 600), no fill |
| Widget row with dividers | `.cn-card:has(> [data-slot='widget'])` is the card; `[data-slot='widget']` padding 24 px 28 px |
| Stat label, number, note | `[data-slot='widget-head']`, `[data-slot='widget-stat']` |
| Page title and description | `.bl-shell-content > * > .bl-section > .bl-section-header .bl-section-title`, `.bl-section-description` |
| List card and rows | `.cn-card-content:has(.bl-list)` padding 0; `.bl-list-item`, `.bl-list-title` (serif 20 px), `.bl-list-description` |
| Table | `.cn-table`, `.cn-table-head`, `.cn-table-cell`, `.cn-table-row` |
| Tabs | `.cn-segmented-control-variant-line`, `.cn-segmented-control-item`; the count is plain text (`.cn-badge` in the control) |
| Status as a dot and a word | `.cn-badge` with a `::before` dot; no dot in the tabs and on a badge with an icon |
| Button | `.cn-button`, `.cn-button-size-*`, `.cn-button-variant-*`, `.bl-action` |
| Input, textarea, select, search | `.cn-input`, `.cn-textarea`, `.cn-select-trigger`, `[data-slot='input-group']` |
| Field | `.cn-field`, `.cn-field-label`, `.cn-field-description`; max width 520 px for a text input in a form card |
| Link bars | `.cn-bar-list`, `--chart-1`, `--chart-bar-opacity` |
| Overlays | `.cn-dropdown-menu-content`, `.cn-select-content`, `.cn-popover-content`, `.cn-dialog-content`, `.cn-toast`, `.cn-tooltip-content` |

Known facts from the first attempts:

- A theme rule that is not in a layer wins over a Tailwind utility. No `!important` is necessary.
- The closed sidebar sets its sizes with `!important`. Scope the sidebar rules with `:not([data-state='collapsed'] *)`.
- The tabs item needs `align-items: stretch` on the control and `display: flex` on each `li`, so that the line is on the hairline.
- A cell with a group of fields is `td > .flex-col > span`. The first `span` is the title.

### Phase 3: view changes in the demo

1. Newsletters list: add the draft card above the tabs (one more query for the newest draft, a panel with a one-row list and a "Continue writing" action).
2. Apply D2, D6 as decided.
3. Dashboard: no mockup exists. Apply the same rules (widget row, chart cards with a heading above) and show the result to Virk.

### Phase 4: Backlit changes

Apply D1, D3, D4, D5, D8, and D9 as decided. Each one is a change to `packages/ui`, `packages/sdk`, or the design system, so discuss each one with Virk first.

### Phase 5: dark mode

Draw the dark version of the Newsletters, Report, and Drawer mockups on the same canvas. Build it only after Virk approves it. Keep the warm greys, and derive the status colours for a dark ground.

## 7. Acceptance checks for each screen

- The page, the sidebar, and each card have the colours of section 3.
- Each serif element of the mockup is a serif, and no other element is.
- Each control is 44 px high with a 12 px radius.
- The left edges are on one line: the page title, the tabs, the card edge. In a card: the row text and the table header.
- No surface has a shadow, apart from the drawer and the overlays.
- A status is a dot and a word with no fill.
- The page has no element with the default look (grey frame, mono number, filled badge, 32 px control).

## 8. Rules for the session that does the build

- Read the mockup file of a screen before you change that screen. Take each value from the file.
- Do not invent a design where no mockup exists. Ask Virk.
- Look at the result in the browser and compare it with the mockup before you report. State what you did not check.
- Virk runs the development server. The application is at http://127.0.0.1:5176.
- A change to `packages/ui` or to the design system needs the agreement of Virk first.
