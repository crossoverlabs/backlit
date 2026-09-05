# Display patterns

This note lists every table in the CRM demo and the display each one needs. It sets
the standard displays Backlit must have before the demo is production grade. The
[gap log](./gap-log.md) tracks each display as a gap.

## The rule

A table is for comparison across many attributes with sort and filter. A list is for a
scan of a few key attributes with one primary action. Cards are for image-led records.
A board is for records that one enum moves through.

Smart Interface Design Patterns states the same rule: a list shows "key data for fast
vertical scanning", a table shows "detailed data for side-by-side comparison". By this
rule, two of the fifteen tables in the demo are tables.

## The display kit

Six patterns cover every table in the demo. Linear, Attio, Twenty, Cal.com, and the
Tremor and Kibo kits ship the same six.

| Pattern   | Row shape                                                            | Reference                                                        |
| --------- | -------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Agenda    | day group, time range, title, people, status chip, row actions       | Cal.com bookings, Google Calendar schedule view                  |
| Timeline  | actor avatar, verb and object, relative time, kind icon, day groups  | Attio activity timeline, Twenty record timeline, Salesforce SLDS |
| Work list | check toggle, title, about, due chip, priority chip, actions, groups | Linear my issues, Attio tasks                                    |
| Bar list  | label, count, money, proportional bar                                | Tremor bar list, Vercel analytics                                |
| Board     | columns by enum, cards with title, money, person, age                | Attio kanban, Twenty pipeline, Pipedrive                         |
| Card grid | image, title, price, meta chips                                      | listing sites, Untitled UI grid lists                            |

Two small displays support them: a people list with an avatar, and a stage path in a
detail header.

## Every table, mapped

| #   | Table                        | Now                         | Becomes                                           |
| --- | ---------------------------- | --------------------------- | ------------------------------------------------- |
| 1   | Agents list                  | 5 columns                   | table stays                                       |
| 2   | Leads list                   | 7 columns, filters, sort    | table stays, avatar on the contact                |
| 3   | Lead: matching listings      | 6 columns, max 10 rows      | card grid, compact                                |
| 4   | Lead: timeline               | 4 columns                   | timeline                                          |
| 5   | Dashboard: my viewings today | 4 columns, one status value | agenda, one day                                   |
| 6   | Dashboard: my overdue tasks  | 4 columns                   | work list                                         |
| 7   | Dashboard: my pipeline       | 5 fixed rows                | bar list with count and value                     |
| 8   | Dashboard: lead sources      | 7 fixed rows                | bar list                                          |
| 9   | Dashboard: recent activity   | 4 columns                   | timeline, compact                                 |
| 10  | Deals list                   | 8 columns                   | board by stage, table as a second view            |
| 11  | Deal: offers                 | 6 columns, 0 to 6 rows      | stacked list, amount first, side and status chips |
| 12  | Deal: parties                | 3 columns                   | people list                                       |
| 13  | Deal: timeline               | 4 columns                   | timeline                                          |
| 14  | Viewings list                | 6 columns                   | agenda grouped by day, table as a second view     |
| 15  | Tasks list                   | 6 columns                   | work list grouped by due bucket                   |

Two tables stay. Thirteen change.

## What this means for Backlit

Agenda, work list, people list and the offers list are one block with different roles
filled. Each row has a leading part, a title, a description, meta chips, a trailing
part, and actions. A `groupBy` field splits rows into sections. ADR 0077 names block
fields by semantic role, so this is one `list` block family, not four blocks.

Timeline, bar list, board and card grid are their own blocks. That is five block
families for thirteen tables.

Gap 10 inline toggle and gap 19 grouped rows become parts of the work list. Gap 24
avatar is a display variant on a ref. Gap 17 stage stepper is the detail header path.

## Proposed order

1. The list block, done. ADR 0159 adds it with five positions: leading, title,
   description, meta, trailing. Tables 3, 5, 6, 11, 12, 14 and 15 are lists now. Gap
   39 tracks the missing sort control, gap 40 the secondary action.
2. Timeline, done. ADR 0163 adds it with six positions: marker, time, title,
   description, meta, body. Tables 4, 9 and 13 are timelines now.
3. Bar list, done. ADR 0164 adds it as the first chart widget: a label, one or more
   number values, the first driving the fill. Tables 7 and 8 are bar lists now.
4. Board. Deals.
5. Card grid with image display. Properties and matching listings.

## Sources

- [Cards vs Lists vs Tables vs Data Grids](https://smart-interface-design-patterns.com/articles/cards-vs-lists-vs-tables-vs-data-grids/)
- [Attio activity timeline](https://attio.com/changelog/2026/new-activity-timeline)
- [Attio kanban views](https://attio.com/help/reference/managing-your-data/views/create-and-manage-kanban-views)
- [Twenty releases](https://twenty.com/releases)
- [Cal.com bookings dashboard](https://cal.com/blog/a-complete-walkthrough-of-cal-com-s-booking-dashboard-its-key-features)
- [Tremor Blocks](https://blocks.tremor.so/)
- [Kibo UI](https://www.kibo-ui.com/)
- [Salesforce activity timeline](https://archive-2_6_1.lightningdesignsystem.com/components/activity-timeline/)
- [Untitled UI dashboards](https://www.untitledui.com/components/dashboards)
