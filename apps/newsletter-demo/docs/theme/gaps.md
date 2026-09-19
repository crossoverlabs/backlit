# Gaps found during the theme work

Date: 2026-09-19.

This file lists each place where `src/client/theme.css` works around a structure of Backlit, and not only sets a look. Each gap tells what the user sees, why it occurs, what the theme does now, and the possible fixes. We go over the gaps one at a time. A gap is closed only when Virk agrees on the fix.

Each gap has a status:

- **Open**: not discussed yet.
- **Agreed**: the direction is agreed, and the details are not.
- **To discuss**: Virk asked for a separate discussion.

## Summary

| Id  | Gap                                                         | Where the fix goes              | Status     |
| --- | ----------------------------------------------------------- | ------------------------------- | ---------- |
| G1  | The page title shows two times                              | `packages/ui`                   | Open       |
| G2  | The breadcrumb always shows the current page                | `packages/ui`                   | Open       |
| G3  | The position of the page title                              | `packages/ui`                   | To discuss |
| G4  | There is no card for one record with an action              | `packages/ui`                   | Open       |
| G5  | A list row has no chevron                                   | `packages/ui`                   | Open       |
| G6  | The trailing values of a list row are a stack               | `packages/ui`                   | Open       |
| G7  | The repeater has no compact variant                         | `packages/ui`                   | Agreed     |
| G8  | The drawer has no header and no footer                      | `packages/ui`                   | To discuss |
| G9  | The report does not show the real email                     | resource                        | Open       |
| G10 | The hint of a markdown field is below the editor            | `packages/ui`                   | Open       |
| G11 | Widgets need a design pass                                  | `packages/ui`, design system    | To discuss |
| G12 | A category bar cannot set the colour of a series            | `packages/sdk`, `packages/ui`   | Open       |
| G13 | The parts of the charts have no classes                     | design system                   | Open       |
| G14 | The count of a tab is a badge                               | `packages/ui`                   | Open       |
| G15 | The section header puts the actions before the search       | `packages/ui`                   | Open       |
| G16 | A group cannot give its blocks one height                   | `packages/ui`                   | Open       |
| G17 | The content wrappers of a section have no class             | `packages/ui`                   | Open       |
| G18 | The sidebar cannot stay open                                | `packages/ui`, design system    | Open       |
| G19 | Numbers use a hard-coded mono font                          | `packages/ui`, design system    | Open       |
| G20 | The card has two layers                                     | design system                   | Open       |
| G21 | The markdown editor sets its font on the element            | design system                   | Open       |
| G22 | A link with the look of a button has no theme class         | design system                   | Open       |
| G23 | Theme rules depend on Tailwind classes                      | `packages/ui`, design system    | Open       |
| G24 | No navigation entry is active on a detail page              | `packages/ui`                   | Open       |
| G25 | A disabled primary button shows as an outline button        | `packages/sdk` or `packages/ui` | Open       |
| G26 | The header buttons have icons that the design does not have | resource                        | Open       |

---

## G1. The page title shows two times

**What the user sees without the theme rule.** At the top of a page, a small title "Newsletters" (14 px). Below it, the large title "Newsletters" (44 px, serif).

**Why.** A view has a title (`view.setTitle('Newsletters')`), and the section of the page has a title (`section('Newsletters')`). They are two separate values. `BacklitPageHeader` (`packages/ui/src/elements/page_header.tsx`) draws the view title as an `h1` in the page header. The section block draws the section title as an `h2`. Thus the page has two headings with the same text.

The view title has a real job: it names the browser tab, and it is the last item of a breadcrumb. Only the `h1` on the page is the duplicate.

**What the theme does now.** It hides the `h1` visually and keeps it for screen readers (`.bl-page-header > h1`).

**Possible fixes.**

1. The page header does not draw the view title when the first block of the page is a section with a title.
2. The page header never draws the view title. The view title names the tab and the breadcrumb only.
3. The section title becomes the `h1`, and the page header draws no heading.

---

## G2. The breadcrumb always shows the current page

**What the user sees without the theme rules.** "Newsletters › [Seed] Issue 12 ● Sent" in the page header. The design wants a pill with a back link only: "‹ Newsletters".

**Why.** A resource sets the breadcrumb only where it is necessary: the create, edit, and show views call `view.setBreadcrumb(...)`, and the top-level views do not. But `PageBreadcrumb` (`page_header.tsx`) always adds the current page as the last item: the record, or the view title when there is no record. A resource cannot ask for "a back link to Newsletters" only.

**What the theme does now.**

- It hides every item except the parent, and it hides all separators.
- It draws the chevron with a mask (`.cn-breadcrumb-link::before`).
- It makes the list element the pill.

**Possible fixes.**

1. A back-link form of the breadcrumb: `view.setBackLink(visitTo(newsletterList, [], { text: 'Newsletters' }))`, drawn as one link with a chevron.
2. An option on `setBreadcrumb` that leaves out the current item.

---

## G3. The position of the page title

**Status.** To discuss.

**What the user sees.** Each page title is at y = 80. A detail page has the breadcrumb pill above the title, at y = 24.

**Why this needs a discussion.** The page header (`h-16`) and the content (`p-6`) have fixed spacing in `packages/ui`, and they have no shared rule for the space above the title. The theme sets the height of the header to 80 px and adds padding on detail pages, only to put every title at the same position.

**What the theme does now.** `.bl-page-header` is 80 px high. On a detail page, the header has 24 px of padding at the top, and the content has 24 px of padding at the top.

---

## G4. There is no card for one record with an action

**What the user sees.** At the top of the Newsletters page, a white box: "● Draft", "Untitled draft" (serif), "Edited 18 Sept 2026, 11:11 am", and a "Continue writing" button on the right. The Main mockup has this box.

**Why.** Backlit has no block for "one record, with a status, a title, a line of facts, and an action". The resource builds it from a panel with a title, a badge, a description, an action, and no content (`draftCard()` in `resources/newsletters.ts`). The panel puts the badge on the same line, after the title.

**What the theme does now.**

- A card with empty content hides the content and gives its padding to the header.
- The title uses `column-reverse` so that the badge moves above the title.
- The action is centred vertically.

**Possible fixes.**

1. A record card block: status, title, facts, and actions, with the order of the design.
2. A layout option on the panel header that puts the badge above the title.

---

## G5. A list row has no chevron

**What the user sees.** Each row of the Newsletters list has a small chevron at the right end, as in the Main mockup.

**Why.** The list block (`packages/ui/src/blocks/item_list_block.tsx`) draws no chevron for a row that has a link.

**What the theme does now.** It draws the chevron with `::after` on each row that has a link, and it reserves 68 px of padding at the right end for it.

**Possible fix.** The list block draws a chevron on a row with a row click. An option can turn it off.

---

## G6. The trailing values of a list row are a stack

**What the user sees.** In the Main mockup, the status and the date are side by side on one line, with fixed widths (status 72 px, date 104 px). Thus the dates align down the list.

**Why.** The list block draws the trailing values as a stack: the first value, and the second value below it (`Stack` in `item_list_block.tsx`).

**What the theme does now.** It changes the stack to a row, and it sets the widths of the two values (`.bl-list-item > .justify-end > .flex-col`).

**Possible fixes.**

1. A layout option for the trailing position: stack or line.
2. Each trailing value becomes a column of the row grid, so the values align without fixed widths.

---

## G7. The repeater has no compact variant

**Status.** Agreed: the repeater needs a variant.

**What the user sees.** On Team addresses, each address is one input with a trash icon button. The label "Email" shows one time, above the first row. The "Add address" button is in a footer of the box, below a line.

**Why.** The repeater block draws each row as a card, with a "Row 1" label, a "Remove" text button, and a label for each field.

**What the theme does now.**

- The row uses `display: contents` and a grid.
- "Row N" is hidden.
- The Remove button becomes an icon button through `font-size: 0`.
- The labels of rows 2 and more are visible only to a screen reader.
- The footer is made with negative margins.
- The cards of the rows lose their box.

**To agree.** The name and the options of the variant, for example `repeater.setVariant('compact')`: one field per row, one label, an icon button to remove, and the add button in a footer.

---

## G8. The drawer has no header and no footer

**Status.** To discuss.

**What the user sees.** The Drawer mockup has a status line, a serif title, a second line, a header below a line, and a footer with "Cancel" and the save button. Backlit shows a plain title, and the save button is in the body of the form.

**Why.** The drawer has no slots for a header or a footer.

**What the theme does now.** It makes the wrapper of the save button into a footer (`margin-top: auto`, a line above it), and it moves the close button.

---

## G9. The report does not show the real email

**What the user sees.** On the report of a sent newsletter, the "Email" section shows the body of the newsletter.

**Why.** The section shows the Markdown through the general reader of Backlit (Streamdown, in `packages/ui/src/primitives/markdown.tsx`), inside a datalist. It is not the email that a subscriber gets. The email comes from the email templates (`src/shared/emails/`), and the draft editor shows it in a preview frame.

This causes two problems:

1. The report and the inbox can look different. The theme makes the reader look like the email: the space between blocks, the bullets, the weight of the links, and the font of the headings.
2. A datalist always shows a label, so the card showed "Body" above the email.

**What the theme does now.** It restyles the Markdown reader (`[data-slot='markdown']`), and it hides the `dt` label in a card that holds Markdown.

**Possible fix.** The report shows the real email with the same preview block as the editor. This is a change in the resource only, and the theme rules for the Markdown reader go away.

---

## G10. The hint of a markdown field is below the editor

**What the user sees.** On Confirmation email, the hint "Use {{newsletter_name}} and {{confirm_url}}…" is between the label "Body" and the editor, as in the mockup.

**Why.** A field draws its description after the control. For a tall control, such as the markdown editor, the hint is then below a long box, far from the label.

**What the theme does now.** It changes the order with `order` in a field that holds a markdown editor.

**Possible fixes.**

1. A field option for the position of the description: above or below the control.
2. A field with a tall control draws the description above the control.

---

## G11. Widgets need a design pass

**Status.** To discuss.

**What the user sees.**

- In a stat, the number and its change ("4,504" and "↗ +13.8%") are in one row that wraps. When the number is wide, the change goes to the next line. In a row of four stats, some stats had the change next to the number, and some had it below.
- For a rate, the change is in percentage points, but it shows with a "%" sign ("+0.1%"). It can read as a relative change.
- A row of widgets gets a line between the widgets from `divide-x`, and the line is on the right side of each widget.

**What the theme does now.**

- It puts the change on its own line in each stat.
- It resets the `divide-x` border, and it draws the line on the left side of each widget after the first.
- The number uses the display font (see G19).

**To discuss.** A design for the stat (value, change, note), the chart widgets, and the caption, as one pass.

---

## G12. A category bar cannot set the colour of a series

**What the user sees.** On the report, the delivery bar shows "Sent" in the text colour, "Queued" in light grey, and "Bounced" in red.

**Why.** `charts.categoryBar()` has no `setColor`. Each series takes the next chart colour. This is decision D5 in `plan.md`.

**What the theme does now.**

- It redefines `--chart-1`, `--chart-2`, and `--chart-3` inside `.cn-category-bar`.
- It changes the legend to one line.
- It sets the height of the segments.

**Possible fix.** `setColor` on the category bar, the same as on the bar list.

---

## G13. The parts of the charts have no classes

**What the user sees.** The link bars are 40 px high, 8 px apart, and the count is in weight 600.

**Why.** The bar list and the legend of the category bar have no class or slot on some parts. The height of a bar comes from its parent `span`, and the gap between rows is on an anonymous parent.

**What the theme does now.**

- It sets the height of the bar through `[data-slot='bar-list-row'] > span:first-child`.
- It sets the gap on `:has(> [data-slot='bar-list-row'])`.
- It styles the legend through `ul` and `li` element selectors.

**Possible fix.** A `data-slot` on each part that a theme must reach.

---

## G14. The count of a tab is a badge

**What the user sees.** "All 15": the count is plain text in the secondary colour, one space after the name.

**Why.** The tabs block draws the count as a badge with a fill.

**What the theme does now.** It removes the fill, the padding, and the dot of the badge, and it sets the gap to the width of a space. It also puts the line of the current tab on the hairline (`align-items: stretch`, `li { display: flex }`).

**Possible fix.** The tabs draw the count as text.

---

## G15. The section header puts the actions before the search

**What the user sees.** The search is before the "New draft" button, as in the mockups.

**Why.** The section header draws the actions first and the filters second. The wrappers of the title and of the actions have no class.

**What the theme does now.** It moves the search with `order: -1`. It finds the wrappers with `:has()`.

**Possible fixes.** The section header draws the filters before the actions. The wrappers get classes.

---

## G16. A group cannot give its blocks one height

**What the user sees.** On the dashboard, "Sources" and "Top links" are side by side, and their boxes have the same height.

**Why.** `group()` is a grid with `items-start`, so each block has its own height.

**What the theme does now.** It sets `align-items: stretch` and `flex: 1` through `div:has(> .bl-section + .bl-section)`.

**Possible fix.** An option on `group()` for equal heights.

---

## G17. The content wrappers of a section have no class

**What the user sees.** The blocks of a page are 36 px apart. A section with a heading is 48 px from the blocks next to it. In a section inside the page, the blocks are 16 px apart.

**Why.** The section block puts its content in two wrappers (`div` in `div`) with no class and a fixed `gap-4`.

**What the theme does now.** It sets the gaps through `> div` and `> div > div`, and it adds a margin through `:has()`.

**Possible fix.** A class on each content wrapper, and a spacing token that a theme can set.

---

## G18. The sidebar cannot stay open

**What the user sees.** The sidebar is always open, with no button to close it.

**Why.** The theme has no design for a closed sidebar yet. Backlit has no option for a sidebar that cannot close. Also, the brand row has `min-h-12` (48 px), and the design wants 32 px.

**What the theme does now.**

- It hides the toggle in the brand row and the rail on the edge of the sidebar.
- It overrides the minimum height of the brand row.
- It sets the size of the toggle.

The keyboard shortcut (Ctrl+B / ⌘B) still closes the sidebar.

**Possible fixes.** An option for a sidebar that cannot close, or a design for the closed sidebar.

---

## G19. Numbers use a hard-coded mono font

**What the user sees.** Numbers in the stats, the counts, and the badges use the text font. The large stat numbers use the display font.

**Why.** These parts have the `font-mono` class in their markup.

**What the theme does now.** It sets `--font-mono` to the text font for the whole application. It sets `font-family: inherit` on the inner element of the stat number. It sets a separate `--font-code` for the markdown editor and for `pre`, `code`, and `kbd`.

**Possible fix.** A `--font-numeric` token for numbers, separate from the code font.

---

## G20. The card has two layers

**What the user sees.** One white box with a 1 px border and a 16 px radius.

**Why.** In the design system, `Card` is an outer frame with a ring and a tinted fill, and `CardContent` is a white panel with its own `border` class inside it.

**What the theme does now.** It makes the card the box, and it removes the border and the fill of `CardContent`.

**Question.** Is the two-layer card the intended design of the design system, or can `CardContent` lose its border?

---

## G21. The markdown editor sets its font on the element

**What the user sees.** The markdown source is in JetBrains Mono, 13/24 px, with 20/22 px of padding.

**Why.** OverType writes its font variables as inline styles on its wrapper.

**What the theme does now.** It overrides `--instance-font-family`, `--instance-font-size`, `--instance-line-height`, and `--instance-padding` with `!important`. This is allowed for rules scoped to OverType.

**Possible fix.** The design system passes these values from theme tokens when it creates the editor.

---

## G22. A link with the look of a button has no theme class

**What the user sees.** "New draft" and "Continue writing" are links with the look of a button.

**Why.** `buttonVariants()` gives the Tailwind classes of a button, but not the `cn-button` classes. This is decision D8 in `plan.md`.

**What the theme does now.** It styles the link through `.bl-action`, and it tells the variant from the `.bg-primary` Tailwind class.

**Possible fix.** `buttonVariants()` adds the `cn-button` classes.

---

## G23. Theme rules depend on Tailwind classes

**Why this is a gap.** These selectors break when the markup changes:

| Selector                          | Part                                                                                |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `.flex-col`                       | The trailing stack of a list row, the group of fields in a table cell, the repeater |
| `.justify-end`                    | The trailing column of a list row                                                   |
| `.text-end.text-muted-foreground` | The date cell of a table                                                            |
| `.bg-primary`                     | The primary link button                                                             |
| `> div > div`                     | The content wrappers of a section                                                   |

**Possible fix.** A `cn-*`, `bl-*`, or `data-slot` name on each of these parts. Each item is small, and most of them close together with G6, G15, G17, and G22.

---

## G24. No navigation entry is active on a detail page

**What the user sees.** On the report of a newsletter, no sidebar entry is active. The mockup shows "Newsletters" as active.

**Why.** An entry is active only when its resource and its view both match the page (`packages/ui/src/elements/sidebar/navigation.tsx:78`). The show view of a newsletter is not in the navigation.

**What the theme does now.** Nothing. CSS cannot fix this.

**Possible fix.** An entry is active when its resource matches the page.

---

## G25. A disabled primary button shows as an outline button

**What the user sees.** On the draft editor, while a value is missing, "Send" is disabled and has the look of an outline button. The resource gives it `primary: true`.

**Why.** Not found yet. `buttonVariantFor` gives `default` for a primary control. So the `primary` flag is probably lost on the path of a disabled target.

**What the theme does now.** Nothing.

**Possible fix.** Find where the flag is lost, and keep it.

---

## G26. The header buttons have icons that the design does not have

**What the user sees.** "New draft", "Add subscriber", and "Send test" have no icon, as in the mockups.

**Why.** The resources give these actions an icon (`icon: 'add'`, `icon: 'paper-plane'`).

**What the theme does now.** It hides the icon of a button with text in a page header.

**Possible fix.** The resources give no icon, and the theme rule goes away. This is a change in the resources only.
