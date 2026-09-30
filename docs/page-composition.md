# Page composition: page types, rules and demo screens

Status: in progress. Started 2026-09-28. This file records the page types of a normal Backlit app, the composition rules for them, and the plan to test the rules with demo screens. It continues `docs/design-polish-plan.md`, which covers the shell and the materials.

## 1. Motivation

The shell and the materials are now good (see `design-polish-plan.md`). The pages inside the shell are still bad. There are two causes.

1. **Too many layers.** A simple page often has a section title, a panel title and then a table. Two of the three layers are chrome, so the page looks heavy and the table looks lost. A lot of bad UI comes from the use of every container at the same time.
2. **The layout is in the wrong package.** `packages/ui` builds most of the page layout itself with raw elements and Tailwind classes. The design system supplies only the surfaces. So a design-system story cannot show a real page, and a theme cannot change the page layout in one place.

We cannot guide app authors until we know which pages need the full hierarchy and which pages must stay flat. The answer depends on the data. Dense data needs more structure; little data needs less. Thus we test the rules with demo screens that use real data, not the clean data that designers use to make a page look good.

## 2. Current state (2026-09-28)

### 2.1 What the protocol allows

- The protocol has no view types. List, record, form, settings and overview are only names that apps use.
- Every container slot accepts every block. The code enforces only these rules: no form in a form, no zone in a zone, a widget group holds only widgets, and the rules of tabs and segments.
- A panel in a panel is not refused.
- The view has a title, a description and a breadcrumb. It has no actions and no filters.

### 2.2 What the apps do

We examined the 25 views in `apps/newsletter-demo` and `apps/bullmq-demo`.

- 22 of 25 views start with a root section that repeats the view title. The view title shows only as a small 14px line in the shell header, and the view has no actions slot. So apps use a root section to get a visible title, actions and filters.
- The two apps put the same content in different containers. The newsletter demo puts every form and table in a panel. The BullMQ demo puts 5 of 9 tables and all forms directly in a section.
- Sections without a title are used only as wrappers (4 times).
- `aside` is used once, `tabs` once, `group` once, `segments` 3 times. A panel in a panel is used 0 times.

### 2.3 What the renderer does

- The page header is one 64px line with a 14px title. It has no icon and no actions.
- A section title is an `<h2>` of the same size at every depth. The contract says that a nested section has a quieter title; the renderer does not do this.
- A panel title is a `div`, not a heading.
- `packages/ui` builds these layouts itself:
  - the page stack
  - the page header
  - the section header row and the main + aside grid
  - the auto-fit grid, in four copies
  - the widget and stat layout
  - the description list
  - the list rows and the timeline rows
  - the pagination row
  - the form button row and the form alert inset
  - six empty-state paragraphs
  - five copies of the tone map
- `packages/ui` does not use some design-system parts that exist: `Timeline`, `TableSortButton`, `FieldGroup`, `FieldSet` and `Empty` (except on the page fallback).
- The widget adds its own padding (`p-5`) and the form alert adds its own inset (`px-5 pt-4`). Inside a panel, this padding adds to the panel padding.

## 3. Page types

| # | Page | Composition |
|---|---|---|
| P1 | **Index** (a list of records) | Page header (title, primary action) → segments or tabs → filters → table in `TableFrame`. No section title and no panel title. With no records, an `Empty` state with the primary action. |
| P2 | **Record** (one record) | Page header (record title, badges, actions) → main + aside. Main: panels with a title (datalist, timeline, a related table). Aside: no panels. The aside holds nested sections with quiet titles, separated by lines (status, customer, address, tags). A section holds one value or a datalist. This follows the Shopify order page. |
| P3 | **Create or edit** | Page header → a form with one panel for each topic. One column, approximately 720px maximum. The form actions are at the end of the form. A long form can put a status panel in an aside. |
| P4 | **Settings** | Page header → annotated sections. The section title and description are in a left column; the panel with the fields is in the right column. Below 768px the columns stack. |
| P5 | **Overview** (dashboard) | Page header → a strip of stats → sections with charts in a grid → a "Recent" panel with a title and a table. |
| P6 | **Drawer or modal** | Sheet header → the fields or the datalist directly. No panels and no sections, because the sheet is the surface. |

## 4. Composition rules

1. **The page header is the only `h1`.** It shows the view title, the description, an icon, badges and actions in the page body. To let apps stop the use of a root section, the view needs page actions (and later filters) in the contract. This change needs an ADR.
2. **One heading for each region.** A section title or a panel title names a region, not both. A section that holds only one panel adds nothing; put its title on the panel.
3. **A section is a label on the canvas.** It has no surface. A nested section has a quieter title. This is a CSS rule on `data-slot` attributes, because composition is CSS only.
4. **A panel is the only surface.** A panel in a panel is not refused. It renders flat: the inner panel has no tray and no surface. This is a CSS rule inside `CardContent`. (Decision of 2026-09-28.)
5. **Leaf blocks draw no padding and no surface of their own.** The container sets the padding. The widget `p-5` and the form alert inset must go.
6. **A drawer or a modal never shows panels or sections chrome.** The sheet is the surface.
7. **A table that is the only content of a page region has no title of its own.** The page header or the section title names it.

These rules are a first version. The demo screens (section 6) test them, and we change the rules from the results.

## 5. Components that move to the design system

`packages/ui` must only map nodes onto design-system components, as it does now with `AppShell`. These components are missing from the design system:

| Component | Replaces in `packages/ui` |
|---|---|
| `PageHeader` (icon, title, description, badges, actions) | `elements/page_header.tsx` layout |
| `Section` with `SectionHeader`, `SectionTitle`, `SectionDescription`, `SectionActions`, `SectionContent`, `SectionAside`, and an `annotated` layout | `blocks/section_block.tsx` layout |
| `Grid` (auto-fit columns) | the grids in `group_block`, `widget_group_block`, `form_fields_block`, `datalist_block` |
| `DescriptionList` | `blocks/datalist_block.tsx` layout |
| `Stat` and `Widget` | `blocks/widget_block.tsx` layout |
| `ItemList` | `blocks/item_list_block.tsx` layout |
| `FilterBar` with the pill, period and panel parts | `blocks/filters_block.tsx` layout |
| `DialogPanel`, `SheetBody` | the content wrappers in `elements/dialog_host.tsx` |
| `FormActions` | the button row in `blocks/form_block.tsx` |

`packages/ui` must also use these existing parts: `Empty` for every empty state, `Timeline` for the timeline blocks, `TableSortButton` for the sort button, and `FieldGroup` in the form fields. The tone map moves to one place.

Each new component gets its own story before a screen uses it.

## 6. Demo screens

### 6.1 Form

- The screens are Storybook stories in the design system, in a `Screens` section. Each screen is a full page on `AppShell` and uses only design-system components. A screen shows the real result and stays as a reference when we tune the theme.
- The screens are grouped by product, not by page type. The amount of data changes the hierarchy, so we need products with different amounts of data.
- Each screen has three states: **first run** (no data), **usual**, and **extreme** (the most data that a real user has).

### 6.2 Products and screens

**Job queue** (dense data, like BullMQ). It tests where each level of the hierarchy is necessary. The screens come from a study of nine products (C25): https://claude.ai/artifact/8JccwjF1JQ1BicPpnRDTeL.

| # | Screen | Type |
|---|---|---|
| 1 | Overview: state counts, throughput and failure rate with a range control, "Failing now" and "Slowest job types" | P5 |
| 2 | Queues: health segments, filters, a table with a health badge and a stacked state bar | P1 |
| 3 | Queue: one page with no tabs. Header with the health, the facts (workers, a link to the schedulers of the queue) and the actions; metric cards; state segments with counts on the jobs table; filters; row selection | P1 |
| 4 | Job: header with Retry and Remove; the error with its causes; Data, Result, Options, Logs; aside with facts, the attempts timeline, parent and children | P2 |
| 5 | Schedulers: a table of all queues with a queue filter, and the edit form in a sheet | P1 + P6 |
| 6 | Workers: a table of all queues with a queue filter, and the client details in a sheet | P1 + P6 |
| 7 | Queue settings: concurrency, rate limit, retries and backoff, retention | P4 |
| 8 | Dialogs: add job, retry all failed, drain, obliterate (type the name) | P6 |

Later: Flows (parent and child jobs as a graph; needs a graph component) and Alerts.

**Support desk** (medium data, people and conversations). It tests record pages, main + aside, tabs and a conversation thread. The screens come from a study of seven products (C29): https://claude.ai/artifact/4Th5RFg5h6EV2iXBPHd6k2.

| # | Screen | Type |
|---|---|---|
| 1 | Tickets: status segments with counts, an Assignee filter ("Me", "Unassigned", teams, people), other filters, a table with SLA chips, row selection | P1 |
| 2 | Ticket: header with the status, the SLA chip and the actions; the thread (replies, internal notes, events) and the composer; aside with properties, requester, SLA targets, previous tickets | P2 |
| 3 | Customer: page tabs Tickets and Notes; aside with the details and the organization | P2 |
| 4 | New ticket: requester, Cc, subject, description; properties in the aside | P3 |
| 5 | Desk settings: business hours (a repeater of time ranges), holidays, SLA targets (a grid of inputs) | P4 |
| 6 | Team: members with presence, role and teams; the Invite dialog | P1 + P6 |
| 7 | Assign: a people picker in a popover, for one ticket and for the selected rows | P6 |

Later: Organization (the parts of the Customer page) and Reports (the job queue Overview tests P5).

**Newsletter** (little data). It tests where a flat page is correct.

| Screen | Type |
|---|---|
| Subscribers: segments, table | P1 |
| Newsletter: delivery stats, top links, details | P2 / P5 |
| Newsletter edit: subject, sender, content | P3 |
| Sender settings | P4 |

### 6.3 Data rules

The data comes from the shape of real systems: Stripe customers, GitHub Actions runs, BullMQ jobs, Zendesk tickets, Shopify orders. It is not made to look clean. Each product includes:

- names and titles that are long enough to wrap or truncate
- empty values in optional fields
- a table with 20 columns
- mixed currencies and large numbers
- error text of 300 characters and a stack trace of 40 lines
- a record with 40 fields
- a timeline with 200 events
- statuses with 12 values
- dates in the past, in the future and "just now"

The data is in fixture files next to the stories, so the screens stay short.

### 6.4 After the screens

Later, the same screens become SDK views that `packages/ui` renders. Where `packages/ui` cannot produce a design-system screen, the difference is protocol work (for example, the view has no actions today). We then have a list of real gaps, not guesses.

### 6.5 Known protocol gaps

These gaps were found before the screens. Each one needs a contract change and an ADR.

| # | Gap | Found in |
|---|---|---|
| G1 | The view has no actions and no filters, so apps add a root section to show them. | App views, section 2.2 |
| G2 | A field cannot show an icon instead of its label, for example an email line or an "orders" line in a customer summary. A field has `name`, `label`, `description` and `link`, and no icon. | Shopify order page, aside |
| G3 | A panel cannot show a row of facts in its header, for example the shipping method and the warehouse above the line items. | Shopify order page, "Unfulfilled" |
| G4 | A table cannot show rows on the tray below its footer, for example the payment methods below the order total. | Shopify order page, "Payment" |
| G5 | The date field's display role has no variant for a time whose tone changes with its distance from now. It needs two variants beside `relative`: `deadline`, a time that counts down and then passes ("in 1h 25m", "−20m"; neutral, then warning near the time, then danger after it), and `age`, a time that counts up ("46 min ago"; neutral, then warning, then danger when it is too old). The value stays a `datetime`, so this is a display variant and not a format: a format tells what a value is, as `precision` does for a date. The tone limits change with the field (an SLA warns 15 minutes before its time, a certificate 30 days before, a heartbeat after 1 minute), so they are flat options on the field, as the options of a number format are, and they apply only when the field sets the variant that uses them (for example a warning limit for `deadline`, and a warning and a danger limit for `age`). The renderer applies the limits against the current time, and the text and the tone change while the page is open, because the server cannot send a tone that changes with the clock. The full date shows on demand. Other fields of the pattern: invoice and task due dates, trial end, renewal, contract end, expiry of a certificate, a domain, a key or a card, a scheduled or delayed run; "Oldest waiting", "Last seen", a last heartbeat, the time since the last reply or the last backup. The screen composes it from `Badge` and `Tooltip` for now. | Support desk, Tickets, SLA column |
| G6 | The protocol has no field kind for files. A ticket message, a customer record and similar records carry attachments: one or more files, each with a name, a size, a type and a preview, shown as a list or as a gallery. This needs file upload support in Backlit first: a `file` kind (or an extended `image` kind), one or many files, the upload path (direct to storage or through the server, with progress), and the display variants. Deferred; it is not part of the design system work. The Ticket screen shows attachments as a marked gap. | Support desk, Ticket, thread |
| G7 | A timeline marker holds only an enum field, shown as a dot. A conversation shows the author on each message. The marker needs to accept an image field in the `avatar` variant as well. | Support desk, Ticket, thread |
| G8 | A form has one `submit` with one label. A reply in a help desk sends and sets the status of the ticket in one step: "Send as Pending" is the default, and a menu offers "Send as Open", "Send as On hold" and "Send as Solved". The protocol cannot express a submit that also sets a field, with a default choice and other choices. The screen draws it as a split button for now. | Support desk, Ticket, composer |

## 7. Plan and state

| Step | Work | State |
|---|---|---|
| 1 | This document | done |
| 2 | Fixture data for the three products | done |
| 3 | Components (section 5), each with a story. Done: `PageHeader`, `Section`, `Grid`, `DescriptionList`, `Widget`, `ItemList`, `FilterBar`, `RangeCalendar`; `Dialog`, `AlertDialog` and `Sheet` changed (C17–C21); `SegmentedControl` redesigned (C22). | in progress |
| 4 | Screens, one product at a time; tune the components and the rules from the results. Job queue: screen set recorded (C25); the missing parts are done (the selection bar, a failed state for `TimelineItem`, the error view). Done: Queues, Queue (C26), Job (C27) and Queue settings (C28). The other job queue screens (Schedulers, Workers, Dialogs) test little that is new; open items from them: a schedule field (cron or interval) and a confirmation that asks for a name. Support desk: screen set recorded (C29); done: Tickets and Ticket (C30). | in progress |
| 5 | `packages/ui` renderers use the components, one file for each step | to do |
| 6 | Contract changes (view actions, view filters), each with an ADR | to do |
| 7 | The screens as SDK views; list the gaps | to do |

## 8. Decisions

| # | Decision |
|---|---|
| C1 | A panel in a panel is not refused in the SDK. It renders flat. |
| C2 | The demo screens are design-system stories on `AppShell`, grouped by product, with real data in three states. |
| C3 | The components come first, then the screens. The screens tune the components. |
| C4 | A nested section has a 14px / 600 title, 24px below the parent header. A line with 24px above and below separates two nested sections that follow each other. |
| C5 | A grid in a grid gets no rule of its own. A grid only places columns; a section or a panel makes a level. |
| C6 | `DescriptionList` looks the same everywhere, in the aside too. Only the container width changes it: a label column when wide, the label above the value when narrow. Values align to the start. Peers sit in a `Grid` of the `sm` size. |
| C7 | The aside of a record page holds nested sections, not panels (P2). |
| C8 | Widgets follow direction A of the widget study (https://claude.ai/artifact/3BHhWBBut9tSu49QkEjUdU), after Shopify Analytics: each metric is a card in a `Grid`, with a 13px / 600 label, a 15px value, the change as coloured text and a spark chart in one row. A chart widget has a 20px value and the chart below it. |
| C9 | Segments and filters sit above the table, on the page: the segments under the page header, then the filter row, then the table card. Segments and tabs are separate parts with separate purposes. Filter study: https://claude.ai/artifact/PzNug4HAPbzjHimBQ12Ra8 |
| C10 | The author picks one filter mode for a page. Inline (the default): every filter is a pill in the row, dashed when empty, the value and × when applied, and "Clear all" when a filter is applied. Panel (opt-in, for many filters): one "Filters" button with the count of applied filters opens a panel that holds every filter. The count is enough; the panel mode shows no pills. |
| C11 | Filters apply as the person chooses them, in both modes. There is no Apply or Done step. |
| C12 | Each filter kind has its own control: `select` (checkboxes for many values, a single choice for one), `text` (a field that applies as you type), `toggle` (a click sets it, no popover), `date-range` (presets and a calendar), `number-range` (a slider and two fields, either end open). `period` is always set, so it is a stepper (‹ period ›, with a unit menu), first in the row. |
| C13 | There is no search field of its own. A search is a `text` filter, and a page can have several. |
| C14 | Sorting is on the column headers of the table, never in the filter row. |
| C15 | Segment counts follow the zone model: when the segments are in the zone of the filters and the resolver counts the filtered data, the counts change with the filters. The design system has no rule for this. |
| C16 | Actions come in two groups (draft, not yet an ADR). Form actions: every control that submits the values of a form (Save, "Save and create new"), drawn as a split button; a variant is the same submit with a different next step. Action bar: visits, record actions and links that do not read the form, side by side in the declared order, with an optional overflow group that the author fills. Both are nodes the author places anywhere; a form action refers to its form by name. |
| C17 | The filter row is `FilterBar` in the design system, built on Base UI and shadcn parts. A `toggle` filter is a pill with a checkbox that is empty or checked; the pill is dashed while the box is empty, and it has no ×. A `date-range` filter holds the presets, then a `RangeCalendar`; a range picked in the calendar clears the preset. A `number-range` pill shows "2–5", "≥ 3" or "≤ 2". The period stepper keeps a minimum width, so the pills do not move for each step, and it cannot step past the current period. In the panel mode, the panel is a `Sheet` with one group for each filter and a Clear button on each applied group; the pills and the panel use the same controls. |
| C18 | Dialogs, confirmations and sheets follow the modal and the stack of Statamic (ui.statamic.dev), mapped onto our tokens. Overlay study: https://claude.ai/artifact/2CBuQsKNzUj3Enm28mgDnq. The backdrop is grey at 20% with no blur (black at 50% in the dark mode). A floating part uses the `shadow-overlay` token. |
| C19 | A dialog is the card material: the tray (`DialogContent`) holds a white `DialogPanel` with the header and the content, and the `DialogFooter` puts the buttons on the tray. It sits one sixth of the height from the top. A long form scrolls in the panel and the footer stays in view. The header does not stick; the × sits in the header and scrolls away with it. |
| C20 | A confirmation (`AlertDialog`) uses the same tray; its header is the white panel. The text is on the left in both sizes. An icon is optional: 20px in front of the title, muted or destructive, with the description under the title text. The buttons follow the shadcn rule: they stack on a phone, sit at the end on a wider screen, and share the width in the small size. A confirmation that needs typed text is a `Dialog` with a field. |
| C21 | A sheet floats 8px from the edges with a 12px radius, a line under the header, a `SheetBody` that scrolls, and the footer on a muted band. The × stays in line with the title. The mobile sidebar is the exception: it stays at the edge with no corners. |
| C22 | Segments (`SegmentedControl`). The author places them; their place chooses the look. In a card, or directly above a table, they are fills: 28px, 8px radius, the current one on a foreground fill of 8% (the Shopify view tab). Anywhere else they are an underlined row. A tone is an `Indicator` dot in front of the label, never a colour on the label, the count or the fill. The count is a plain muted number (`SegmentedControlCount`), never a badge. An icon can lead the label. Segments directly followed by a table make one box, wherever the pair sits: the segments on white with a line under them, then the grey header row and the white rows to the edges (the Shopify index table). When the pair is everything in a panel, the panel surface is the box. Segment study: https://claude.ai/artifact/758DdSzxDcncn9egrx87vZ; card study: https://claude.ai/artifact/L8HPGGifwWyLfJZh8soeDd. |
| C23 | Actions (draft; the protocol design waits, the design comes first). An author places actions in four places: the page (the page header), a section (the section header), a panel (the panel header) and the panel footer. Table rows and list rows keep their own row actions. An action is a link (it goes to a place), a trigger (it opens a dialog, a sheet or another overlay), or a submit (it sends an action, with the values of a form or without a form). One `ActionBar` part serves the four places, and a submit tied to a form is a `FormActions` split button. The place changes only the size and the alignment. |
| C24 | The action model (draft for the protocol; it replaces the overflow group of C16). Each action has an emphasis, primary or secondary, which sets how it looks and where it sits: at most one primary per place, any number of secondary actions, the secondary actions first in the declared order and the primary last. Any action can hold sub-actions in a dropdown: the primary only as a split button (a click runs its default action); a secondary action as a split button or as a menu with no default. There is no "⋯" overflow, and the renderer never moves actions: many actions form their own groups, and at a narrow width the row wraps. Destructive is a tone of any action: a primary destructive action has the red fill, a secondary destructive action has the red outline. A Cancel that the author declares is a secondary action with the outline. The dismiss button that a dialog, a confirmation or a sheet draws by itself is not an action of the model, and it keeps the ghost look (C19, C20). |
| C25 | The demo screens come from real products and the design system only. What the protocol can render today does not limit them; the protocol adapts after the screens (steps 5–7). For the job queue product: the state of a job changes with segments with counts, because a BullMQ job has one state; the queue is one page with no page tabs, as in bull-board: its metrics are cards above the jobs, and schedulers and workers are global pages with a queue filter that the queue header links to (a BullMQ worker is only a Redis client entry: id, address, age, idle); a job opens on a record page, not in an expanded row; the jobs table has row selection with a bulk bar, and the "all in this state" actions stay; Flows and Alerts come later. The time cell with a relative time over the full date is a pattern, not a part. The attempts timeline is a `Timeline` composition. The error view (mockup: https://claude.ai/artifact/REFRn6y5HX6ZHaqzg18j4U) draws the value of an error field. The author places the field (in a panel, in a description list, on the page); the view has no surface of its own. The value is `{ name, message, stack?, cause?, errors? }`, where `stack` is one raw string, `cause` is one error and `errors` is a list of errors, to any depth. The view shows the thrown error with its name and message in red and its stack as raw text, clipped to 8 lines with "Show all N lines". It never parses frames. The causes ("Caused by") and the grouped errors (a numbered list) show the name and the message only, never a stack. Limits: 5 causes, 10 children, 3 levels; an error already shown reads "Same error as N". Copy gives the complete error: the stacks joined with "Caused by:" lines and `[errors][i]:` lines, and `name: message` when an error has no stack. The frontend only reads properties; it never uses `util.inspect`. The actions for selected rows follow the Shopify admin (mockup: https://claude.ai/artifact/XfJbAFUeAhVfGRT4rXdLb6); a floating bar was tried and dropped. `SelectionBar` takes the place of the header row while rows are selected: in a table it goes in the first head after the select-all checkbox and lies over the row, and the column names stay in their cells, hidden, so the columns keep their widths; in a list it sits in `ItemListHeader`, a header row on the card tray that otherwise shows "Showing N items". The count comes first, as a ghost button with a menu ("Select all N", "Clear selection"), 14px apart from the actions; the actions follow on the left, as outline buttons of the `sm` size, so the bar keeps our type scale. It has no key hints until an author can give an action a shortcut. A selected row is the card mixed with 6% of the foreground. A `TimelineItem` status colours its indicator: completed with success, failed with destructive, current with the foreground. |
| C26 | Findings from the Queues and Queue screens. The Queues table has a stacked state bar in place of the count columns: `CategoryBar` takes `colors` (chart tokens), and with `showTooltip` it shows each state and its count on hover and on focus; the job states use the same hues everywhere (waiting 4, active 1, delayed 7, failed 8, completed 3). A wide table scrolls inside its tray, so the tray shows on all sides; the header row starts at the top edge of the tray, so a vertical line on a header cell reaches the top; there is no scroll shadow (Shopify has none; both tries were dropped). A sticky cell takes one local layer (`z-1`) in a table that isolates its layers; z-index priorities such as 10 and 20 are not used in new work, and the cleanup of the others waits until the screens are done. A spark chart plots the same metric as its value, the card names the period in a footnote, and `SparkAreaChart` with `showTooltip` shows the value of a point on hover, in a tooltip drawn in the page body because a card cuts off what goes outside it; a spark chart in a metric row shrinks to 40px before the row wraps. A page number link grows past its square for long numbers. Spacing: `AppShell` stacks page blocks 16px apart and a `Section` stands 24px apart from its neighbours; inside a section, blocks are 16px apart, so segments and a table in one section meet. The Queue page is the page header, a section with the metric cards, and a section with the filters, the state segments and the jobs table. On the Queues index, the one action ("Add job") is primary (P1). |
| C27 | The Job page (P2) is the page header and one section with a main column and an aside. The header has the state badge, the job name with a link to its queue, and the actions: Remove job (destructive outline), then Retry job (primary) for a failed job or Promote for a job that waits. The main column has an Error card with the `ErrorView`, then a card with the payloads. A job with no error has no Error card; the card is not shown empty. The payloads are tabs (Data, Result, Options, Logs), because each one is a different panel; segments are for one value that filters the same content (C9). The payloads show in a `CodeBlock`, and an empty tab shows an `Empty` state. The aside has Details (a `DescriptionList`), Attempts (a `Timeline` made from the job events, newest attempt first, each with its message and duration, and "Added to the queue" last), and Parent and children (a compact `ItemList`, 8 children and "View all N"). |
| C28 | Settings (P4) save for each panel, as in Stripe and GitHub, and not with one save bar for the page (Shopify). The author chooses the forms: one form for each panel, or several panels in one form. The form actions sit at the end of the form, in `FieldActions` after its fields, because the submit belongs to the form node and the renderer draws it there; a panel footer cannot hold it, because the panel does not know the forms in it. The actions are disabled until the form is dirty; a save with a failed field does nothing, and the field shows its error. The Queue settings page has four annotated sections (Processing, Rate limit, Retries, Retention), one form each; a unit is in the label ("Timeout in seconds"), and an empty field means no limit. A `Select` whose values are not the text that a person reads takes its options as `items`, because the trigger cannot read the text of the items while the list is closed (Base UI); shadcn does the same. |
| C29 | The support desk screens come from a study of Zendesk, Freshdesk, Help Scout, Front, Intercom, Plain and Chatwoot. The sidebar is static (Tickets, Customers, Team, Settings) and shows no counts, because the navigation comes from the manifest and an entry has no values that change. On the Tickets page, segments with counts select the status, because a ticket has one status; an Assignee filter selects who ("Me" and "Unassigned" first). The ticket properties save at once, one change at a time, as in five of the seven products; this is not the settings rule (C28), because a property is one value and not a form. Assign is a people picker in a popover, not a modal; no product uses a modal. The repeater is tested in business hours (one or more time ranges for each day); team members are a table with an Invite dialog, as in all products. The thread is a record timeline: a message is a row with a body, and an event is a row with no body, so it shows as one line, as in Help Scout, Front and Chatwoot. The marker of a message is the avatar of its author (G7); an internal note shows an "Internal note" badge in its header, and the body has no tone of its own. The composer is a plain markdown editor in both modes. The server removes the quoted part of an email reply, and a "View original" action shows the full email. The send button sets the status ("Send as Pending"). The SLA chip shows the time to the next target in the two largest units: neutral, warning under 15 minutes, destructive when breached (Zendesk). Organization and Reports come later. |
| C30 | The Ticket page (P2). The main area has three tabs: Thread, Requester (a Contact card and the earlier tickets) and Details (the custom fields in a card). The aside holds the properties and the SLA targets. The Thread tab has the composer above the conversation, as in Help Scout and Zendesk. The composer is a `tabs` block with two forms, Reply and Internal note, because they are two actions; each form ends with its submit in `FieldActions`. The conversation is a flat card titled with the count ("5 messages, newest first"). The messages come newest first; each one opens and closes, only the newest starts open, and a closed message shows one line of its text, as in Gmail. An event is one line with a dot. The screen added these parts: in `Timeline`, a marker that holds any child (an avatar, an indicator or an icon) with 4px to the rail on each side, one rail column for all items, the description and meta lines, the actions, a compact density, and collapsible items with a trigger and a preview; `TimelineDate` is a position that holds `RelativeTime`. `Separator` has a `dot` variant to join values on one line, and `BadgeGroup` holds several badges 4px apart. `DescriptionListValueTitle`, `DescriptionListValueDescription` and `DescriptionListValueMedia` show a value of two lines, with an avatar or not, as the table cell parts do. `Card` has a `flat` variant: one white surface with a line and no second surface, for content that brings its own cards. `FieldActions` ends a form. Alignment and space: a badge takes its baseline from its text, and the page heading aligns all its children on the first line of the title, whatever they are; the first section is 32px below the page header; the aside is 32px from the main content and scrolls with the page, because a sticky aside taller than the window hides its last panels; a tab panel starts 24px below the tab line and puts 16px between its children; a nested section that follows other content has a line above it, at any depth. |