# Design polish plan: default theme and shell

Status: in progress. Started 2026-09-28. This file records the decisions that Virk made in the session of 2026-09-28, the plan, and the state of each step. Update the "State" column when a step changes.

The page layout inside the shell (page types, composition rules and demo screens) continues in `docs/page-composition.md`.

## 1. Motivation

The design system looks unfinished next to good admin products. The first design system copied dashboard templates. Those templates get their look from dense content: many widgets, charts and colours. A real Backlit app starts with one sidebar item and one table. With so little content, the page looks empty and unfinished.

Good admin products look complete with little content. The frame and the materials make the page look complete, not the content. The frame is the shell header, the canvas, the page sheet and the page header. The materials are the surface levels, the shadows and the finish of the controls.

The goal: a page with one sidebar item and one table of 5 rows looks complete and professional.

## 2. References

| Reference | What we took from it |
|---|---|
| Statamic control panel demo, https://demo.statamic.com/cp/dashboard | Structure: dark shell header, canvas, white sheet, page header with actions, table on a grey tray, control depth. |
| Statamic design system, https://ui.statamic.dev/ | Its `Panel` is our `Card` (the grey tray). Its `Card` is our `CardContent` (the white surface). The table's header row sits on the tray. |
| Shopify admin (Virk's test store) and 3 Shopify screenshots | The neutral colours. Shopify uses pure greys with no hue, and its primary button uses the text colour. |

### 2.1 Statamic, measured at a 1298px viewport

Statamic uses Tailwind zinc. Every neutral we measured is a zinc step.

| Part | Value |
|---|---|
| Shell header | 56px, zinc-800 |
| Sidebar | 192px wide, 28px rows, group labels 14px / 500 in full contrast |
| Sheet | white, 16px radius, 1px zinc-200 border, 48px side padding |
| Page title | 25px / 500, −0.25px tracking, icon on the left, actions on the right |
| Tray | 16px radius, 7px padding |
| Table | header row on the tray (38px), body cells white (46px rows, 12px × 18px padding), corner cells with a 12px radius, borders on the cells |
| Input | 40px high, 16px text, 8px radius, shadow `0 2px 3px -2px` at 15% |
| Primary button | 40px, gradient, inset top highlight, shadow `0 2px 4px -2px` at 37% |

The Statamic body text is 14px, the same as ours. The difference is in the page title, the control heights, the content padding and the tray padding.

### 2.2 Shopify, measured from the Polaris tokens

| Role | Value |
|---|---|
| Header bar | `#0a0a0a` |
| Sidebar | `#ebebeb` |
| Page | `#f1f1f1` |
| Surface | `#ffffff` |
| Border | `#e3e3e3`, strong `#cccccc` |
| Text | `#303030`, secondary `#616161` |
| Icon | `#4a4a4a`, secondary `#8a8a8a` |
| Primary button | `#303030`, hover `#1a1a1a` |
| Type | Inter, body 13px / 450, page title 18px / 600 |
| Dark mode | none |

## 3. Rules for this work

These rules come from Virk's corrections during the session.

1. **Learn from the references. Do not copy them.** Take their structure and their materials. Do not take their identity: the exact chrome colour, the radii and the typefaces must be our own. Other identities (for example "warm desk", "ink rail", "soft tint" in the shell study) are for future Backlit themes, not for the default theme.
2. **Keep our token set.** Set reference values on our existing tokens. Do not add, remove or rename tokens to match a reference. When a reference has fewer roles than we do, use one of its values again or a value between two of its values.
3. **Composition is CSS only.** Backlit renders components in the order of the protocol tree, for example `Card > Table`. A component must not read its children in code to change its structure. Any "looks different inside X" rule is a CSS rule on `data-slot` attributes.
4. **One file per step.** Virk reviews each change before the next one.
5. **Check both modes in Storybook** after each visual change.
6. **The shell header has its own token group, `--shell-header-*`** (D13). A theme sets it once; it is the same in both modes.

## 4. Decisions

| # | Decision |
|---|---|
| D1 | The default theme uses the Shopify greys on our tokens. Dark mode is our own. It reuses Shopify greys where they fit. The shell header (`--shell-header` `#2a2a2a`, see D13) has the same colour in both modes, as in Statamic. In dark mode it is lighter than the page; a near black bar gave too much contrast. |
| D11 | Dark mode follows the measured Statamic dark mode. The area under the header is one surface (`--sidebar` = `--background` = `#1a1a1a`). The page is not a sheet: it meets the edges, and a dark frame line (`--sidebar-border` `#0a0a0a`) separates it from the sidebar. Lines of the frame are darker than the surface; lines in a part (`--border` `#2a2a2a`) are lighter. Table rows `#1f1f1f`, tray `#121212` with a black top line (a well). |
| D12 | In both modes the area under the header has a 16px top radius and a frame line along its top. `ShellHeader` styles the element after it, and the sidebar wrapper takes the header colour, so the corners show it. |
| D13 | The shell header has its own tokens, as the sidebar does: `--shell-header`, `-foreground`, `-muted`, `-field`, `-border`, `-accent`. The default values follow the measured Statamic header: bar `#2a2a2a`; white 85% text, white 50% muted, black 40% field, white 10% border, white 8% accent. The dark-mode tokens were tuned for a dark page and gave the search field no contrast on the bar, so the header does not use them. `--invert` is for tooltips only. |
| D16 | The frame is a design system component, `AppShell`. The `ui` shell only fills its slots with data, so a Storybook story shows the frame of the real application. |
| D15 | The icon family is Hugeicons, stroke rounded (`@hugeicons/react`, `@hugeicons/core-free-icons`), at stroke width 2 on the 24 unit grid (about 1.3px at 16px). Phosphor is removed from the design system. `createIcon` in `icons/registry.tsx` makes a registry icon from a Hugeicons icon, for an application's own icons. Stories draw from `stories/story_icons.tsx`. `apps/bullmq-demo` still imports Phosphor and must move. |
| D14 | Header detailing from Statamic: 16px side padding, 13px breadcrumb with chevron separators (6px apart), a `/` between the brand and the breadcrumb with 12px on each side, 32px sidebar trigger, `ShellHeaderSearch` (32px, 12px radius, black field, white ring, `⌘K` key), 28px round-square avatar. |
| D2 | `--accent` stays indigo. |
| D3 | The shell header is dark and spans the full width. It keeps the breadcrumb. |
| D4 | Each page has a page header with an icon, a title, a description, badges and actions. Add it to the design system first. Page actions in the contract come later. |
| D5 | Three new shadow tokens: `--shadow-control`, `--shadow-surface`, `--shadow-primary`. |
| D6 | The table draws its own tray. A new `TableFrame` part holds the table and its pagination on one tray. |
| D7 | Card and table rules (CSS only, only when a table is the only child of `CardContent`): with no card header, `CardContent` becomes transparent and the table tray joins the card tray; with a card header, `CardContent` stays white and the table is plain. Other content keeps the normal white surface. |
| D8 | The sidebar width and the group-label style change in the shell phase. |
| D9 | The new components are named `ShellHeader` and `PageHeader`. |
| D10 | A card never holds text next to a table. Mixed content is a callout or a form. |

## 5. Plan and state

### Phase 1: Colours

| Step | File | Change | State |
|---|---|---|---|
| 1 | `themes/default.css` | Shopify greys on our tokens, light and dark | done |
| 2 | `card.tsx` | card tray `bg-muted/50` → `bg-muted` | done |

### Phase 2: Materials

| Step | File | Change | State |
|---|---|---|---|
| 3 | `index.css` | shadow tokens (D5) | done |
| 4 | `button.tsx` | `shadow-primary` on `default` and `primary`, `shadow-control` on outline variants, fill under the transparent border | done |
| 5 | `input.tsx`, `input_group.tsx`, `select.tsx` | `shadow-control` | done |

The first `--shadow-primary` recipe had a dark bottom line and a strong top highlight. It looked bad in both modes. The final recipe is `inset 0 1px 0 rgb(255 255 255 / 0.12), 0 1px 2px rgb(0 0 0 / 0.2)`.

### Phase 3: Surfaces

| Step | File | Change | State |
|---|---|---|---|
| 6 | `card.tsx` | tray 6px padding and 18px radius; `CardContent` uses `shadow-surface`; header and footer padding `px-3.5 py-3` | done |
| 7 | `table.tsx` | the table draws its own tray; body cells carry the fill, borders and corners; row states use `--table-cell-bg`; 1px cell shadow hides seams at fractional column widths | done |
| 8 | `table.tsx`, `ui/src/blocks/table_block.tsx` | `TableFrame`; the table block wraps the table and the pagination in it | done |
| 9 | `card.tsx` | the card and table rules (D7) | done |
| — | `card.stories.tsx`, `table.stories.tsx` | stories for each case in D7, form stories, and `InTableFrame` | done |

### Phase 4: Shell

| Step | File | Change | State |
|---|---|---|---|
| 10 | `sidebar.tsx` | `--header-height` offset (default 0), 192px width, group labels 14px / 500 in full contrast. The active item in light mode is white with a faint shadow (`0 1px 1px` black 6% and a black 4% ring). The shell selects the `inset` variant in step 13. | done |
| 11 | new `shell_header.tsx` | `ShellHeader`, `ShellHeaderBrand`, `ShellHeaderSearch`, `ShellHeaderActions`. A 56px bar on the `--shell-header-*` tokens (D13, D14). Stories `Default` and `AboveSidebar`. | done |
| 12 | new `PageHeader` | icon, title, description, badges, actions | to do |
| 13a | new `app_shell.tsx` | `AppShell` owns the frame: the sidebar provider, `--header-height`, the page sheet and the content box (1280px max, centred; 48px sides from 1024px up, 24px below; 32px top, 24px bottom). Slots: `header`, `sidebar`, `notice`, `children`. Story `UI / App Shell`. | done |
| 13b | `ui/src/elements/shell.tsx` | renders `AppShell`; the banner and the page header go in `notice` | done |
| 13c | `ui` shell | pass a `ShellHeader` (brand, breadcrumb, search, user) in `header`; give `BacklitSidebar` the `inset` variant; move the brand out of the sidebar | to do |
| 14 | `ui/src/elements/page_header.tsx` | render `PageHeader` with the view title and description; actions empty until the contract has them | to do |
| 15 | `ui/src/elements/sidebar/brand.tsx` | move the brand into `ShellHeader` | to do |
| 16 | `layout.stories.tsx` | rebuild the layout story on the new shell | to do |

### Phase 5: Deferred

- The page title and the icon are out of balance. The icon is too small.
- The tabs or segmented control look weak and sit too close to the title.
- The type scale.
- Control heights: 40px inputs and buttons, 16px input text.
- The first-run empty state.
- The record page layout.
- Page actions in the contract.

## 6. Mockups

- Shell study: https://claude.ai/artifact/FB7Piexv6uiTiS54264cbe. It shows the current state, three identity variants and the Statamic-structure reference frames.
- Neutral study: https://claude.ai/artifact/SNeSuTQGR6pzf7xQbs9uEv. It shows the shell in the Shopify greys, zinc, stone, olive and mauve, in light and dark mode.

## 7. Open items

1. **Hover on striped rows.** A hovered row has the same fill as a stripe, so the hover does not show on a striped row. A stronger hover mix fixes this.
2. **`apps/bullmq-demo` icons.** It imports Phosphor for its navigation. Move it to Hugeicons through `createIcon`.
3. **Table block in an app.** Steps 8 and 9 are checked only in Storybook. Check a table page in an app, for example the newsletter demo.
