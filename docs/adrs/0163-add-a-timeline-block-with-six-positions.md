# 0163. Add a timeline block with six positions

- Status: Accepted; the pair named by [[0161]], the item form by [[0162]]
- Date: 2026-09-05

## Context

A timeline shows what happened to one record, or across a team, in the order it
happened. The CRM demo drew its three timelines as tables: a lead's activities, a deal's
activities, and the dashboard's recent activity. A table gives a date column, a text
column, and a name column to rows that are events, and it draws a call with no outcome
the same as a comment with a long body.

The requirements in timeline-requirements.md come from six products across five
domains: Shopify's order timeline, BambooHR's employee history, Stripe's payment
lifecycle, PagerDuty's incident timeline, GitHub's issue timeline, and the CRM
timelines of Attio and Salesforce. All six fit the same six positions. What differs
between domains is the content inside the positions and the precision of the time,
not the layout.

## Decision

Add a timeline block. A row is an event on a rail, drawn through six positions:

| Position      | Takes                          | Draws                                                                                 |
| ------------- | ------------------------------ | ------------------------------------------------------------------------------------- |
| `marker`      | one enum field, optional       | a dot on the rail colored by the option's tone; the label is the row's assistive text |
| `time`        | one date field, required       | the event time, by the field's precision, zone, and variant                           |
| `title`       | one field or several on a line | the header; the row link when the row leads somewhere                                 |
| `description` | one field or several on a line | under the header, muted                                                               |
| `meta`        | up to four fields              | small values: badges, references, durations                                           |
| `body`        | one field, optional            | a card under the header: a comment, a note, a failure message                         |

A row without a marker draws a plain dot. Rows draw in the order given; newest first
and oldest first are both used, and the resolver decides. A time can be in the future.

The block comes as the pair every block that shows many rows gets ([[0161]]):
`record-timeline` reads every row through the fields on the node, and `item-timeline`
lets each row describe itself ([[0162]]). `timeline(rows)` builds the first,
`timeline(rows, (item, row) => { ... })` the second. Row click, row actions, density,
pagination, sorting, and defect reporting are the list's, under the same names. Compact
density drops the description and the body.

`body` takes one field. A changeset with before and after values per attribute is a
dedicated field kind, added later; several fields in `body` are not a way to express
it. Attachments and an avatar or icon marker wait for their field kinds. Links inside a
sentence wait for annotated text.

The following are not the block's job and have a home already: the sentence, which
the presenter writes; merging consecutive events; durations between steps; filtering by
category; the comment composer, which is a form; live updates, which are zone refresh;
and a stepper, which is a different block.

## Consequences

- The three CRM tables become timelines with no resolver change. The lead timeline
  service's own sentences and statuses draw as they are.
- The demo's timeline study page shows the block over five domains from literal rows,
  so the block's fit can be checked without a second app.
- Second precision on the time (finance, operations) waits on the date field: its
  display shows minutes. That is a field change, not a timeline change.
- Grouping rows under a day or month heading is deferred until a second domain asks.
- The item timeline repeats the list item's builder code. Each block can change alone,
  the way the list repeated the table's ([[0159]]).
