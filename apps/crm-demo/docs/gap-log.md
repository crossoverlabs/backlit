# Gap log

This log lists the Backlit affordances the CRM demo needs and does not have. The
[north star](./north-star.md) sets the priority:

- `must`: one of the five journeys cannot complete without it.
- `should`: the journey completes, but the screen is not production grade.
- `later`: second pass work.

Each entry records the workaround the demo uses until the gap is closed. When a gap is
closed, record the ADR and remove the workaround from the demo.

| #   | Missing affordance                               | Needed by                                   | Workaround                                                      | Priority | Status              |
| --- | ------------------------------------------------ | ------------------------------------------- | --------------------------------------------------------------- | -------- | ------------------- |
| 1   | Current user on the context                      | assignment defaults, my tasks, agent switch | middleware reads a cookie                                       | must     | workaround in place |
| 2   | Lookup-backed filter                             | filter by agent, area, contact, tag         | select filter with options loaded at start                      | must     | open                |
| 3   | Number range filter                              | price, budget, bedrooms                     | none                                                            | must     | closed by ADR 0170  |
| 4   | Datetime input                                   | viewing time, task due                      | none                                                            | must     | closed by ADR 0158  |
| 5   | Table empty state                                | every list                                  | callout above the table                                         | must     | open                |
| 6   | Locale for number and currency display           | INR digit grouping                          | format on the server as text                                    | must     | open                |
| 7   | Tabs block                                       | contact, property, deal detail              | stacked panels                                                  | should   | open                |
| 8   | Timeline block                                   | activity feed                               | none                                                            | should   | closed by ADR 0163  |
| 9   | Chart widgets: bar, donut, line                  | dashboard, reports                          | stat widgets and tables                                         | should   | open                |
| 10  | Inline row toggle and select                     | task done, deal stage on a row              | fieldless `submitTo` action                                     | should   | open                |
| 11  | Week and day calendar                            | viewings                                    | calendar extension month view                                   | should   | open                |
| 12  | File and image field kind with upload            | photos, documents                           | seeded URLs, no upload                                          | later    | open                |
| 13  | Image display and gallery                        | property cover, gallery                     | URL as text                                                     | later    | open                |
| 14  | Card grid list variant                           | properties                                  | table                                                           | later    | open                |
| 15  | Map block and lat-lng picker                     | property address                            | number inputs                                                   | later    | open                |
| 16  | Kanban board                                     | deals                                       | table by stage                                                  | later    | open                |
| 17  | Stage stepper display                            | deal detail                                 | enum badge                                                      | later    | open                |
| 18  | Bulk selection and actions                       | assign leads, tag contacts                  | one row at a time                                               | later    | open                |
| 19  | Grouped rows                                     | tasks by due bucket                         | three tables                                                    | later    | open                |
| 20  | Rich text                                        | description, notes                          | textarea                                                        | later    | open                |
| 21  | Global search                                    | shell                                       | per-list search                                                 | later    | open                |
| 22  | Download response and CSV export                 | reports                                     | none                                                            | later    | open                |
| 23  | Multi-step form                                  | property create                             | sections in one form                                            | later    | open                |
| 24  | Avatar display                                   | agents, contacts                            | text                                                            | later    | open                |
| 25  | Status badge in the view header                  | detail pages                                | badge in a datalist                                             | later    | open                |
| 26  | Manifest route runs no middleware                | sign-in                                     | the host guards `/manifest` itself                              | must     | workaround in place |
| 27  | Shell slot for a user menu and sign out          | sign-out, agent switch                      | a `/logout` route typed in the address bar                      | should   | workaround in place |
| 28  | Client hook for a 401 response                   | session expiry                              | the app layout re-checks the session on each navigation         | should   | workaround in place |
| 29  | Enum radio and checkboxes inputs                 | intent, call outcome, amenities             | the renderer draws a select for every static enum               | should   | open                |
| 30  | Currency display without decimals                | every rupee amount                          | none                                                            | should   | closed by ADR 0167  |
| 31  | Date input defaults to a plain text box          | closed on, valid until                      | none                                                            | should   | closed by ADR 0158  |
| 32  | Day picker writes a full timestamp               | every date-only field                       | none                                                            | should   | closed by ADR 0158  |
| 33  | Datetime picker edits in UTC                     | viewing time, task due                      | none                                                            | must     | closed by ADR 0158  |
| 34  | A form always posts its view's args              | a prefilled form in a view with params      | a second action that declares the view's params                 | should   | workaround in place |
| 35  | Row action initial data loses to the row         | interest level on complete                  | none; the select starts empty on a row action                   | should   | open                |
| 36  | Page refresh after an action moves the scroll    | every row action on a long page             | none                                                            | should   | open                |
| 37  | Calendar picker names days and months in English | every date picker                           | none; the day picker locale is not derived from the Intl locale | should   | open                |
| 38  | Business calendar for closed days and holidays   | viewing time, task due                      | none; the picker offers every day                               | later    | open                |
| 39  | Sort control on a list block                     | viewings list, tasks list                   | the list shows the resolver's default order                     | should   | open                |
| 40  | Secondary action on a list row                   | task done toggle                            | Done and Reopen sit in the row actions menu                     | should   | open                |
| 41  | Label before a value on a list line              | offer valid until, task due                 | the value is left off the list; the detail page has it          | should   | open                |
| 42  | Unit after a number                              | viewing duration, bedrooms, area            | the value is left off the list                                  | should   | open                |
| 43  | Link to a filtered list                          | a pipeline bar to the deals at that stage   | none                                                            | should   | closed by ADR 0169  |

Entry 18 is deferred by the launch roadmap. It does not move before the first release.

## Sign-in findings

The sign-in page is the one custom React page in the demo. It tests how a host adds a
plain page beside Backlit. What it showed:

- A custom page outside the shell is easy. The root route renders an outlet. The sign-in
  page is one child. A pathless layout route checks the session, then mounts
  `BacklitApp` and `BacklitShell` for every Backlit route under it.
- The Backlit middleware can put the agent on the context with `Object.assign` and a
  `declare module '@backlit/sdk'` augmentation of `RequestContext`. A resolver then
  reads `ctx.agent` with full types. A first-party user slot would remove the
  augmentation from each app.
- The manifest is not a Backlit request, so the middleware never sees it. Without a
  host guard, the navigation leaks to anyone.
- The client has no place to react to a 401. After the session expires, a view shows
  the error response. The layout route's session check hides this on the next
  navigation.
- The shell has no header slot, so the signed-in agent and the sign-out control have no
  home. The agents list shows the agent in the view description as a stand-in.

## Already covered

Create and edit forms, page and dialog surfaces, confirmation dialogs, small action
forms, ref pickers with params and create-in-drawer, many-ref inputs, enum checkboxes,
phone and email display, relative dates, zone refresh, currency display, sort,
pagination, and notifications.
