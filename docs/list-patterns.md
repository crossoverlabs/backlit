# List patterns: research

Status: research done 2026-09-29. This file records the list patterns found in design systems and in real products, the rules they agree on, and the needs that the Backlit list block does not cover today. It is the input for the list mockup and the `ItemList` component (see `docs/page-composition.md`, section 5).

## 1. What Backlit supports today

ADR 0159 and ADR 0161 define two list blocks:

- `record-list`: records read through fields keyed by position. It has sorting.
- `item-list`: each item carries its own entries. It has no sorting.

A row has five positions:

| Position | Takes |
|---|---|
| `leading` | one field, or a stacked pair |
| `title` | one field, or several on one line (required) |
| `description` | one field, or several on one line |
| `meta` | up to four fields |
| `trailing` | one field, or a stacked pair |

A list also has `density` (`default` or `compact`), a row click, row actions (a menu), and pagination. ADR 0159 leaves three things for later decisions: grouping, selection, and a control bound to an action on the row.

## 2. Sources

### 2.1 Design systems

| System | Component | Main lesson |
|---|---|---|
| Shopify Polaris | ResourceList, ResourceItem | A list helps the user find an object and open its detail page. The whole row is the link; there is no chevron. Shortcut actions show on hover and never on small screens. Paginate at more than 50 items. Show a count when the list shows a part ("Showing 50 products"). |
| Atlassian | Menu (ButtonItem, LinkItem, Section) | The element comes from what the row does: a button for an action, a link for navigation. Sections with a title and a separator. |
| GitHub Primer | ActionList, NavList | Leading visual for all rows or for none. Trailing text has no interaction. A trailing action is a separate button with its own focus. Dividers only for rows of several lines. Do not mix single and multiple selection. |
| IBM Carbon | Contained list, Structured list | Row sizes 32, 40, 48 (default) and 64px. A header with a title of 1 to 3 words. Use a data table when the list needs column headers or nesting. |
| Salesforce Lightning | Tile, Activity timeline, related-list card | A related list on a record page shows 6 rows in a wide region and 3 in a narrow region, then "View All". |
| GOV.UK | Summary list, Task list | In a task list the whole row is the link, because users click the status. No links inside the text of a row. |
| Material Design 3 | Lists | Rows of one, two or three lines: 56, 72 and 88dp. The end holds a value, an icon, a checkbox or a switch. |
| Apple HIG | Lists and tables | "A disclosure indicator reveals the next level in a hierarchy." The chevron means navigation only. An info button is a different control. |
| SAP Fiori | List, ObjectListItem | Separate item types: `Navigation` shows a chevron, `Active` is clickable with no chevron, `Detail` has an edit button. Group headers, "More" to grow the list, text for no data. |
| Microsoft Fluent 2 | List | When selection is the main action, a row click selects. When it is secondary, Space selects and Enter runs the main action. |
| shadcn/ui | Item | Media, content (title, description), actions, header, footer. The link examples show a chevron in the actions. |

Workday Canvas returned no pages, and SAP Fiori pages refused access; the Fiori evidence comes from the OpenUI5 source.

### 2.2 Products

The products come from HR, CRM, project, finance, support, developer and commerce software. HR software uses lists more than any other kind.

| Area | Product and screen | Row |
|---|---|---|
| HR | BambooHR "Who's out", Factorial "Today", HiBob home | Photo, name, reason or occasion, date. A small widget, read only. |
| HR | BambooHR inbox, Rippling approvals, Personio inbox, Workday My Tasks | Requester, request, dates or balance, then Approve and Deny. Personio shows them on hover. Rippling expands the row. Workday has two densities and bulk approval. |
| HR | HiBob My Tasks, Lattice action items | A completion checkbox (on the right in HiBob), a title, a due date. |
| HR | Gusto onboarding, Deel onboarding tracker | A checklist with progress. Some items are locked because the law requires them. |
| HR | Lattice goals, Culture Amp review cycle | A title, an owner, a progress bar, a status. |
| HR | Gusto recent paystubs, payroll history | A date first, an amount at the end, the row opens the document, "View all". |
| HR | Greenhouse pipeline | Short lists for each stage, at most 10, with the days in the stage and a colour for urgency. |
| HR | Ashby interviews, Lever interviews, Remote contracts, Gusto benefits | One main verb for each row: Claim, Complete feedback, Sign, Enroll or Waive. |
| HR | Factorial team status | Employees grouped by status: missing clock-in, clocked in, not in office. |
| CRM | Salesforce related lists, HubSpot association cards | A card on the record page, a count in the header, a few rows, "View all". HubSpot shows up to 6 properties for each row. |
| CRM | Pipedrive activities | A completion checkbox, a type icon, a subject, the linked deal, a due date. Grouped as Overdue (red), Today and Upcoming. |
| Project | Asana My Tasks | Sections that collapse, and the app keeps the state. |
| Project | Linear inbox, GitHub notifications | Unread state, a reason label, relative time, Done or Snooze, grouped by repository or date, keyboard navigation, selection of many rows. |
| Support | Intercom inbox | "Waiting since", up to 3 viewer avatars and then "+N". |
| Finance | Brex reimbursements | Selection checkboxes, bulk Approve or Deny, an undo banner for 6 seconds. |
| Finance | Mercury transactions | Group headers with money in and money out totals. |
| Finance | Expensify to-dos, Ramp inbox | Rows by type: Review, Submit, Approve, Pay. |
| Developer | Sentry issues | Counts and a trend sparkline at the end. |
| Developer | Vercel deployments | A row menu: Redeploy, Promote, Delete. |
| Commerce | Shopify order line items | A thumbnail, a title, a variant chip, price times quantity, a total. |

The source links are in the research reports of 2026-09-29. The main ones: polaris-react.shopify.com (resource-list), primer.style (action-list), carbondesignsystem.com (contained-list), design-system.service.gov.uk (task-list), developer.apple.com (lists-and-tables), help.salesforce.com (related lists), support.greenhouse.io (visual candidate pipeline), support.gusto.com (onboarding checklists), help.lattice.com (goal progress), knowledge.hubspot.com (cards on records), brex.com (expense reimbursements).

## 3. Patterns

| # | Pattern | Row | Container | Examples |
|---|---|---|---|---|
| L1 | Object list | media, title, secondary line, meta, value or status at the end; the row opens the record | page, related list | Polaris, Fiori, Vercel |
| L2 | Glance widget | photo or dot, name, one line, date or value at the end | dashboard widget | BambooHR who's out, Statamic latest articles |
| L3 | Related list | as L1, few rows, a count and "View all" in the header | card on a record page | Salesforce, HubSpot, Gusto paystubs |
| L4 | Approval or queue | requester, request, meta, one or two verbs at the end | page, inbox, widget | Rippling, Personio, Ashby, Gusto benefits |
| L5 | Task or checklist | completion checkbox, title, due date; a done state; a locked state; list progress | page, side panel | HiBob, Pipedrive, Gusto onboarding |
| L6 | Progress or status | title, owner, progress bar, status | page | Lattice, Culture Amp |
| L7 | Ledger or history | date first, title, amount at the end | record page, page | Gusto payroll history, Mercury |
| L8 | Notification or triage | unread dot, reason, title, relative time, Done or Snooze | inbox page | Linear, GitHub, Intercom |
| L9 | Grouped list | any row, under group headers with a count or total, groups that collapse | page, widget | Pipedrive, Asana, Mercury, Factorial |
| L10 | Metric row | title, counts, sparkline at the end | page, widget | Sentry |
| L11 | Settings row | title, description, a switch or a "Change" link at the end | settings page | Material, GOV.UK summary list |
| L12 | Timeline | type icon, actor and action, time, a composer | record page | Shopify timeline, Salesforce activity |

L12 is the timeline block, not a list. A ranked list with a bar behind each row (top links, top customers) is the `BarList` chart, not a list.

## 4. Rules the sources agree on

1. **A list is for finding one object and acting on it or opening it.** A table is for comparing attributes across rows, for sorting by columns, and for column headers. (Polaris, Carbon, Fluent, Apple, GOV.UK.)
2. **The chevron means navigation.** It shows only when the row opens the next level or a detail page. A row that runs an action, selects or toggles shows no chevron. The chevron is optional: Polaris and GOV.UK make the whole row a link and show no chevron. (Apple, Fiori, shadcn.)
3. **One main target for each row.** A link for navigation, a button for an action. Other actions are separate controls with their own focus; they do not trigger the row. No links inside the text of a row.
4. **Selection is a control at the start of the row.** Single and multiple selection do not mix in one list. Bulk actions show when rows are selected, named verb and noun.
5. **A completion checkbox is a different control from a selection checkbox.** It changes the item, not the selection.
6. **A leading visual is on every row or on none.**
7. **Dividers are for rows of several lines.** Rows of one line can go without them.
8. **Long lists paginate or grow.** Polaris paginates at more than 50. A short list in a card shows a few rows and "View all" (Salesforce: 6 wide, 3 narrow).
9. **Empty states:** one for "no records yet" and one for "no results" after a search or a filter.
10. **Loading:** a skeleton for the list; a spinner in a row replaces its leading visual.
11. **Hover-only actions are not the only way.** Actions that show on hover are not available on touch screens, so the same action must be on the detail page or in a menu.

## 5. Needs that the five positions do not cover

| # | Need | Seen in | Kind of work |
|---|---|---|---|
| N1 | A chevron at the end when the row click navigates | Apple, Fiori, shadcn | renderer only: the row click exists |
| N2 | One or two action buttons at the end (Approve, Deny, Claim, Sign) | Rippling, Personio, Ashby, Gusto | protocol: an action control on the row (ADR 0159 left this open) |
| N3 | Selection and bulk actions | Brex, Workday, GitHub, Polaris | protocol: selection (ADR 0159 left this open) |
| N4 | A completion checkbox with done and locked states | HiBob, Pipedrive, Gusto | protocol: a control bound to an action |
| N5 | Group headers with a count or a total, groups that collapse | Pipedrive, Asana, Mercury | protocol: grouping (ADR 0159 left this open) |
| N6 | A count and "View all" in the header, a row limit | Salesforce, HubSpot, Gusto | the panel header and pagination may cover it; check in the mockup |
| N7 | A progress bar in a row | Lattice, Culture Amp, Deel | a field display variant (progress) |
| N8 | A sparkline at the end | Sentry | a field display variant, or not a list |
| N9 | An avatar stack with "+N" | Intercom | a field display variant for a list of people |
| N10 | A date block at the start, relative age ("waiting 3 days") | Gusto, Intercom, Greenhouse | a date display variant |
| N11 | An urgency marker separate from the status | Greenhouse, Pipedrive, Linear | a field display variant (dot) or the leading position |
| N12 | A row that expands to show details | Rippling | protocol, or open a drawer instead |
| N13 | Undo after an action on a row | Brex | action feedback, not a list concern |
| N14 | An empty state for each list | all widgets | renderer only |

N1 and N14 are renderer work only. N7 to N11 are field display variants, so they work in tables too. N2 to N5 and N12 need protocol decisions.

## 6. What the protocol can draw today

Checked against the contract and `packages/ui` on 2026-09-29. Mockup: https://claude.ai/artifact/Bxo9z4nsKm83EGaURNbx1e

| Pattern | Today | Missing |
|---|---|---|
| L1 object list | partial | labels and tone on counts in `meta`, the chevron |
| L2 glance widget | partial | the date block, an empty state for each list |
| L3 related list | yes | the chevron. The count is a panel badge; "View all" is a visit action on the panel. |
| L4 approval | partial | row actions exist only as a menu; buttons on the row need a decision |
| L5 checklist | no | the `checklist` block (D3) |
| L6 progress | yes | nothing: the number format `progress` draws a bar, the status is an enum badge |
| L7 ledger | partial | the date block |
| L8 triage inbox | partial | the unread state. The avatar (`image`, variant `avatar`), relative dates and badges work. |
| L9 grouped list | no | grouping, and the `checklist` block |
| L10 metric row | partial | a sparkline field variant |
| L11 settings row | as a form | a form whose boolean fields draw as rows (D4) |

The status dot works today: the enum display variant `indicator` draws it.

## 7. Decisions

| # | Decision |
|---|---|
| D1 | In `meta`, a number draws its field label before its value ("Waiting 1,903"). A count with no label has no meaning in a row. Renderer work only. |
| D2 | A number value can carry its own tone, as a currency value carries its own code ([[0132]]): `{ value: 2417, tone: 'danger' }`. The resolver decides the tone for each value. It works in tables too. Protocol change; needs an ADR. |
| D3 | A to-do list is its own block, `checklist`, not a list. Checking an item changes data: it needs an action for each item, optimistic feedback and undo, a done state, locked items and progress for the list. It draws with the same design-system row parts as the list. Protocol change; needs an ADR. |
| D4 | Settings rows with switches are a form, not a list. Each switch is a boolean input, and the form has the actions. The form needs a layout that draws its fields as rows. |
| D5 | A date block is a new date display variant (for example `calendar`). It works in tables too. |
| D6 | `ItemList` is built first for the patterns that work today: L1, L2, L3, L6, L7, L8, L10. The gaps above follow as separate steps. |
