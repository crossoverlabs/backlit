# 0159. Add a list block with five positions

- Status: Accepted; amended by [[0161]]
- Date: 2026-09-04

## Context

The table is the only block that shows many records. Thirteen of the fifteen tables in
the CRM demo do not show tabular data. A day's viewings, a task list, the offers on a
deal, the parties to a deal, and a set of matching listings each show a few key
attributes per record with one primary action. A table gives them columns to compare
when there is nothing to compare, and it hides the one value that matters in the same
weight as the rest.

Every product list on the web draws the same row: something at the front, a title, a
line under it, a row of chips, one value at the end, and the controls. shadcn Item, Ant
Design List, Material UI List, and Flutter ListTile all ship this row with the same
positions and different names. None of them binds fields to the positions; the
developer fills the markup for each screen.

## Decision

Add a `list` block. A list shows records through five positions on a row. The author
names the fields that fill each position. The renderer draws each value through the
field's own kind and display variant, the same as a table cell.

| Position      | Takes                         | Draws                                                 |
| ------------- | ----------------------------- | ----------------------------------------------------- |
| `leading`     | one field, or a stacked pair  | before the text: an avatar, an image, a time, a dot   |
| `title`       | one field, or several on a line | the main line, the row link when the row has one      |
| `description` | one field, or several on a line | the line under the title, muted, truncated            |
| `meta`        | up to four fields             | a row of small values: badges, relative dates, people |
| `trailing`    | one field, or a stacked pair  | the end of the row, right aligned                     |

A line of several fields renders each field by its own kind and joins them with a
middle dot. The block never composes a sentence. A sentence is a text field the
resolver writes.

A stacked pair draws the first field as the value and the second under it, smaller and
muted. The trailing position is right aligned in every case. A number or a date in it
sets tabular figures. There is no per-case alignment.

The title is required. The other four positions are optional. A position that is not
filled takes no space. A null value on a line is skipped.

The block has one layout knob, `density`: `default` or `compact`. Compact drops the
description line and tightens the row.

The list shares the table's record machinery and protocol members. The rows come
first, through `list(data)`, so every callback knows the row type ([[0127]]). The
target registry, `$click` and `$actions` on each row, `onRowClick`, `setRowActions`,
`setPaginator`, `setSorter`, and `onDefect` are the table's ([[0129]], [[0155]],
[[0157]]). The node's `pagination` and `sorting` members are the table's types. The
row is the table's row.

The authoring API mirrors the table. A table takes its fields as a list. A list takes
its fields keyed by position:

```ts
list(viewingsToday.rows)
  .setFields({
    leading: [
      viewings.get('scheduledAt').configure({ displayVariant: 'time' }),
      viewings.get('durationMinutes'),
    ],
    title: viewings.get('property'),
    description: [viewings.get('contact'), viewings.get('agent')],
    trailing: viewings.get('status'),
  })
  .onRowClick(linkTo(() => viewingDetail, (row) => [row.id]))
  .setRowActions(viewingActions())
```

The node carries the fields keyed by position, not in one flat list. A field can
appear in two positions with two configurations. Its value is built once, by the first
builder that names it, and each position draws that value through its own field node.

The word "slot" is not used. A slot is a named, closed opening on a view ([[0009]]).
A position is a place on a row that fields fill.

Three things are not part of this block. Grouping is a state pair the table needs too,
and gets its own decision. Selection is a block concern the table needs too, and gets
its own decision. A control bound to an action at the start of a row, the secondary
action, extends `submitTo` and gets its own decision. No new display variant ships
with this block.

## Consequences

- Six tables in the CRM demo become lists with no resolver change. The resolver
  computes the same values a table column would need.
- A table stays the display for comparison across many attributes, numeric comparison
  across rows, and edits across many rows.
- The table's row and its pagination and sorting members become shared protocol types
  with neutral names. The table's node does not change on the wire.
- The list and the table build their target registry and their row values the same
  way. The code is duplicated in the list builder, not shared, so each block can
  change on its own.
- The renderer draws every position through the field registry. A host that registers
  a display primitive for a kind changes the list and the table at once.
- A list without a title is an authoring error and is refused when the node is built.
  A leading or trailing position with more than two fields, and a meta position with
  more than four, are refused the same way.
