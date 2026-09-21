# Default theme: design brief and measured tokens

Status: draft. Not a decision. Measured on 2026-09-21.

This file is the input for Claude Design. Part 1 is the brief. Part 2 is the measured token table.

## Part 1: Brief

### Goal

Design the default theme of Backlit. Backlit is a framework for internal applications. A usual page has a sidebar, a page header, and one table or one form.

### Test

The page must look complete with one sidebar item and a table with 5 rows. Do not add charts, images, statistic tiles, or progress bars to make the page look complete.

### References

- Catalyst: https://catalyst-demo.tailwindui.com/
- Statamic 6 control panel: https://ui.statamic.dev/ and the 2 attached screenshots.

The two references use the Tailwind zinc scale. Stock shadcn uses the same scale. The palette is thus not the cause of the quality difference. The surface steps, the shadows, and the gradients are the cause.

### What to take from each reference

| Layer | Catalyst | Statamic 6 |
|---|---|---|
| Frame | Sidebar on a gray canvas. Content in a raised white panel. Content with a maximum width. | Dark top bar with breadcrumbs, search, and user. The panel comes up from below the bar with a large radius. |
| Surfaces | 2 levels: canvas and panel. | 3 levels: canvas, gray tray, white card. |
| Table | No wrapper. No vertical lines. Muted header. Hairline rows. The full row is a link. | Status dots. Monospace dates. Count pills. |
| Controls | Flat and quiet. | Depth: a 1px border, a shadow that is heavier at the bottom, a light gradient. |
| Sidebar | Switcher at the top. User at the bottom. Small active marker. | Group labels. Nested items with a guide line. |

### Fusion rules

1. **Frame.** Use the Statamic frame: a dark top bar and a raised content panel. The sidebar is on the canvas and has no border. The sidebar has the Catalyst structure: a switcher at the top and the user at the bottom.
2. **Sections.** Each section or panel is a tray. The tray header has the title, the count, and the actions. The white card has the content. The tray footer is optional. The tray is a 7px frame around the card.
3. **Table.** The table body is one white card that floats in the tray. The column header is on the tray. Use the Catalyst row style in the card: hairline dividers and no vertical lines. Add status dots and monospace dates.
4. **Controls.** Use the Statamic depth at half strength. This is a shadow alpha of 0.15 to 0.20. The Statamic value is 0.37.
5. **Primary button.** Dark, with a gradient, an inset top highlight, and a bottom shadow.
6. **Accent.** One accent colour. Use it only for status, links, and the focus ring.
7. **Radius.** Tray 16. Card 12. Control 8.
8. **Text.** Base size 14px. Page title approximately 24px with weight 600. Do not use 16px text in tables.
9. **Neutrals.** Zinc with a small cool tint. The canvas, the tray, and the card must be 3 different steps that you can see.

### Constraints

- Use shadcn token names only.
- The only new structure is the frame and the tray.
- The theme must work in light mode and in dark mode.

### Screens to make

1. A list page with one sidebar item and a table with 5 rows.
2. The empty state of the same page.
3. A form page with a main column and a side column.
4. Dark mode for each of these 3 screens.

Do not make a dashboard.

### Variations

Make 3 variations. Each variation changes only one property:

1. Dark top bar, or no top bar.
2. Tray on each section, or tray only on tables.
3. Control depth at full strength, or at half strength.

### Free decisions

The measured values are anchors. The tool decides these items:

- The final neutral tint.
- The accent colour.
- The spacing rhythm.
- Dark mode.

### Output

- CSS variables with shadcn token names, for light mode and dark mode.
- The specification of the tray: header, card, footer, padding, radius, and shadow.
- The specification of the frame: top bar, sidebar, and content panel.

## Part 2: Measured tokens

Source of the values:

- Catalyst: computed styles from the DOM of `/orders` and `/settings`, light mode, viewport 1440×900.
- Statamic: computed styles from the DOM of the Storybook stories, light mode.
- Values with the mark "(screenshot)" are pixel samples from the 2 Statamic screenshots. The screenshots are palette PNG files. Each of these values can be wrong by 1 or 2 steps.

A colour with `@` has an alpha value. For example, `#000@0.37` is black at 37% alpha.

### Surfaces

| Surface | Catalyst | Statamic |
|---|---|---|
| Canvas and sidebar | `#f4f4f5` | `#f4f4f5` (screenshot) |
| Top bar | none | `#27272a` (screenshot) |
| Content panel | `#ffffff`, radius 8, padding 40, content `max-width` 1152 | `#ffffff`, large radius, not measured |
| Tray | none | `#f0f0f2`, radius 16, padding `0 7px 7px`. With no header, the padding is 7px on all sides. |
| Card in tray | none | `#ffffff`, radius 12, padding `20px 18px` |
| Sidebar active item | No fill. A 2×20 bar in `#09090b` at the left. | Fill `#ebebed` (screenshot) |
| Count pill | none | `#eaeaeb` (screenshot) |

### Sidebar

| Item | Catalyst |
|---|---|
| Width | 256 |
| Item | height 36, radius 8, padding 8, gap 12, icon 20 |
| Item text | 14/20, weight 500, `#09090b` |
| Group label | 12/24, weight 500, `#71717b` |

The Statamic sidebar is not in Storybook and is not measured.

### Shadows

| Element | Catalyst | Statamic |
|---|---|---|
| Panel or card | `0 0 0 1px #09090b@0.05`, `0 1px 2px #000@0.05` | `0 0 0 1px #e4e4e7`, `0 2px 4px -2px #000@0.37` |
| Table body | none | `0 3px 2px -1px #e6e6e6`, `0 1px 2px #e6e6e6`, radius 12 |
| Default button and input | `0 1px 3px #000@0.10`, `0 1px 2px -1px #000@0.10` | `0 2px 3px -2px #000@0.15` |
| Dark button | The shadow above, and `inset 0 1px 0 #fff@0.15` | `inset 0 1px 0 #fff@0.25`, `0 2px 4px -2px #000@0.37` |
| Pressed button | none | `inset 0 2px 4px #000@0.10` |
| Switch thumb | not measured | `0 10px 15px -3px #000@0.10`, `0 4px 6px -4px #000@0.10` |

### Controls

| Control | Catalyst | Statamic |
|---|---|---|
| Height | 36 | 40 base, 32 small, 24 extra small, 48 large |
| Radius | 8. The inner layer is 7. | 8. Extra small is 6. |
| Button text | 14/24, weight 600 | 14/20, weight 500. Small is 13px. |
| Button padding | `5px 11px` | `0 16px` base, `0 12px` small, `0 24px` large |
| Default button | not measured | gradient `#ffffff` to `#fafafa`, border `#d4d4d8`, text `#18181b` |
| Dark button | fill `#18181b`, border `#09090b@0.90`, text `#ffffff` | gradient `#3a3a3e` to `#28282d` (screenshot). Storybook shows indigo. |
| Filled button | not measured | fill `#000014@0.05` |
| Subtle button | not measured | text `#71717b`, no fill |
| Pressed button | not measured | gradient `#e4e4e7` to `#f1f1f3` approximately, border `#d4d4d8` |
| Input | border `#0a0a0a@0.10`, fill `#ffffff`, 14/24, padding `5px 11px` | border `#d4d4d8`, fill `#ffffff`, 16/22, weight 425, tracking -0.16px, padding `8px 12px` |
| Select trigger | not measured | The same as the default button. Text 16/24. |
| Switch | not measured | 44×24, track `#e4e4e7`, thumb 20 `#ffffff` |
| Tabs | not measured | 14/20, `#71717b`, tab padding `4px 8px`, bottom line `#e4e4e7` |

### Badge (Statamic)

Height 24. Radius 4. Text 13.2/22, weight 400. Padding `0 9px`. Border 1px.

| Colour | Fill | Border | Text |
|---|---|---|---|
| Default | `#fafafa` | `#d4d4d8` | `#3f3f47` |
| Green | `#f0fdf4` | `#05df72` | `#008236` |
| Red | `#fef2f2` | `#ff6467` | `#c10007` |
| Yellow | `#fefce8` | `#fdc700` | `#a65f00` |
| Blue | `#eff6ff` | `#8ec5ff` | `#1447e6` |
| Black | `#18181b` | `#000000` | `#ffffff` |

The rule for each colour: the fill is the 50 step, the border is the 300 or 400 step, the text is the 700 step.

### Table

| Part | Catalyst | Statamic |
|---|---|---|
| Header | 14/24, weight 500, `#71717b`, padding `8px 16px`, bottom border `#0a0a0a@0.10` | 14/20, weight 500, `#18181b`, padding `8px 16px`, is on the tray |
| Cell | 14/24, `#09090b`, padding 16. Muted text is `#71717b`. | 14/20, `#18181b`, padding `12px 10px 12px 18px`, fill `#ffffff` |
| Row height | 57 | 45 |
| Divider | `#000014@0.05` | `#e4e4e7` |
| Corners | none | The 4 outer cells have a radius of 12. |

### Type

| Item | Catalyst | Statamic |
|---|---|---|
| Family | Inter | system UI stack |
| Body text | `#09090b` | `#18181b` |
| Muted text | `#71717b` | `#71717b` |
| Page title | 20/32, weight 600 | not measured |
| Section title | 14/24, weight 600 | not measured |
| Description | 14/24, `#71717b` | not measured |
| Rule between sections | `#0a0a0a@0.10` | not measured |

### Not measured

- Dark mode, for the two references.
- The Statamic frame in the DOM: top bar, sidebar, content panel, and the radius of the content panel.
- The Statamic page title and section title.
- Hover states and focus states.
