# Gap log

This log lists the Backlit affordances the newsletter demo needs and does not have.
The [north star](./north-star.md) sets the priority:

- `must`: one of the six journeys cannot complete without it, or the founder sees it in
  the first three minutes.
- `should`: the journey completes, but the screen is not production grade.
- `later`: second pass work.

Each entry records the workaround the demo uses until the gap is closed. When a gap is
closed, record the ADR and remove the workaround from the demo. The CRM demo
[gap log](../../crm-demo/docs/gap-log.md) records the shared gaps first. This log
repeats a shared gap only when the demo needs it, and gives the CRM number.

| #   | Missing affordance                                                                          | Needed by                                     | Workaround                                                    | Priority | Status |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------- | -------- | ------ |
| 1   | Markdown text format: an editor input with a preview pane and a rendered display            | compose, issue page                           | none                                                          | must     | closed by ADR 0165 |
| 2   | Rendered email preview: a host markdown preview that reads the form                         | compose, review, issue page                   | none                                                          | must     | closed by ADR 0171 |
| 3   | Line and area chart widgets with x-axis markers                                             | growth chart, opens by hour                   | stat sparkline, bar list                                      | must     | open   |
| 4   | Live zone refresh: a polling interval on a zone, and a client API the host calls            | sending progress, dashboard                   | manual reload                                                 | must     | deferred |
| 5   | Progress format: a count against a total                                                    | sending                                       | none                                                          | must     | closed by ADR 0166 |
| 6   | Authorable empty state with text, icon, and one action (CRM 5)                              | every list, drafts                            | callout above the list                                        | must     | deferred |
| 7   | Compact figures and pinned decimals (CRM 6, 30)                                             | every stat, every rate                        | none for fields; the stat still takes a string until gap 8    | must     | closed by ADR 0167 |
| 8   | Stat with a numeric value, a prior value, and a renderer-computed delta                     | dashboard tiles                               | description text written by the resolver                      | should   | closed by ADR 0172 |
| 9   | Page-level primary action in the view header                                                | New issue, Import, Send                       | section action bar, which is the decision                     | should   | declined |
| 10  | Tabs block (CRM 7)                                                                          | issue report, subscriber page                 | stacked panels                                                | should   | closed by ADR 0174 |
| 11  | Segments block: one select filter as a row of buttons                                       | issues list                                   | none                                                          | should   | closed by ADR 0168 |
| 12  | Grouped rows in a list (CRM 19)                                                             | issues by status, timeline by issue           | three lists                                                   | should   | open   |
| 13  | Danger tone on an action dialog, with the count in the button label                         | send, suppress, archive                       | plain dialog                                                  | should   | open   |
| 14  | Avatar or initials display in the leading list position (CRM 24)                            | subscribers, subscriber header                | text                                                          | should   | open   |
| 15  | File upload request and a storage-backed file field (CRM 12)                                | CSV import                                    | a host route outside Backlit                                  | should   | deferred |
| 16  | Download response (CRM 22)                                                                  | CSV export                                    | a host route outside Backlit                                  | should   | open   |
| 17  | Link to a filtered list from a tile or bar (CRM 43)                                         | bounced tile to bounced subscribers           | a visit control beside the tile until the stat has a link     | should   | closed by ADR 0169 |
| 18  | Live recipient count as the audience changes (form zones, ADR 0146, deferred)               | compose                                       | count on the review page only                                 | should   | open   |
| 19  | Shell header slot for the signed-in user and sign out (CRM 27)                              | Supabase Auth                                 | a logout URL                                                  | should   | open   |
| 20  | First-party current-user slot on the request context (CRM 1)                                | middleware                                    | declaration merging, as in the CRM demo                       | should   | open   |
| 21  | Status badge in the view header (CRM 25)                                                    | issue page, subscriber page                   | badge in a datalist                                           | should   | open   |
| 22  | Bulk selection and actions (CRM 18)                                                         | tag, unsubscribe, delete subscribers          | one row at a time                                             | later    | deferred |
| 23  | Navigation badge counts                                                                     | Drafts (3)                                    | none                                                          | later    | open   |
| 24  | Number range filter (CRM 3)                                                                 | rate buckets on the sent list                 | none                                                          | later    | closed by ADR 0170 |
| 25  | Period filter on the dashboard                                                              | window other than thirty days                 | fixed window                                                  | later    | open   |
| 26  | Chat block in the contract and SDK, not only the playground extension                       | agent stretch                                 | the playground extension                                      | later    | deferred |

Entries 4, 6, 15, 22, and 26 are deferred until the code cleanup. Entry 22 is also
deferred by the launch roadmap. It does not move before the first release.

Entry 9 is declined. A page action goes in a section action bar. The view header
does not get one.

## What already fits

No work is needed for these. The demo uses them as they are.

- The list block for issues and recipients, with density and row actions.
- The timeline block for the subscriber page.
- The stat widget with a sparkline.
- The bar list for acquisition sources and top links.
- Dialog and drawer targets for row actions and small forms.
- Filters with URL state, multi-column sort, and pagination.
- Action responses with redirect, refresh, and notifications.
- The Hono host with Drizzle over Postgres, as in the CRM demo.

## Gap 4 in detail

The send progress is the first screen where Backlit must show data it did not request.
Two designs are possible and the demo needs one of them:

1. The zone declares a refresh interval. The client refetches the zone on that clock
   while the view is open. Simple, no host code, but the dashboard and the issue page
   poll for nothing when no send is running.
2. The client exposes a refresh function for a named zone. The host subscribes to
   Supabase Realtime on the send row and calls it on each change. No polling, but the
   host writes client code beside Backlit.

The demo needs both. The interval covers the progress zone without a host. The function
covers the Realtime path the founder wants to see. Both are a zone concern, not a
sending-page feature.
