# 0164. Add a bar list widget as the first chart

- Status: Accepted; `onBarClick` renamed to `onClick` and the link to a filtered list
  added by [[0169]]; moved under the widget's chart by [[0172]]; drawn on the chart
  library, with its value columns in the tooltip, by [[0173]]; one value, no max, and
  the sort order by [[0190]]
- Date: 2026-09-05

## Context

The dashboard drew two rankings as tables: open deals by stage with their value, and
leads by source. A table of numbers answers "how much" per row; it does not answer
"which is biggest" at a glance. The display patterns doc names the bar list for both.

A bar list is a chart in every library that ships one. Tremor, Chakra, and the
analytics products that use it most, Plausible and Umami, all draw it the same way: one
label per row, one or more numbers beside it, a fill whose length is the first number's
share, and a link on the label. None of them draw it with a chart engine. Chakra puts it
under charts and draws plain markup. Its rows are aggregates, points of a series, not
records with an identity.

Backlit will add chart widgets, bar, donut, and line, on a chart library. The question
was whether the bar list should wait for that library or draw itself.

## Decision

Add a `bar-list` widget. It is the first member of the chart family, and it draws
itself.

**Family.** It registers in `Widgets`, sits in a widget group beside stats, and takes
the series shape the chart widgets will share: rows of aggregates read through fields,
one label field and one or more number fields. A resolver that feeds a bar list feeds a
bar chart with no reshaping.

**Rendering.** No axis, no tick, no tooltip, and no chart library. The fill is a width
on an element, one blue tint for every bar. The label tells rows apart; tones stay on
badges elsewhere. The values draw through the number primitive as columns at the end
of the row, under a header row of their labels. The label is the link when the row
leads somewhere. A screen that needs an axis or a hover value needs the bar chart
widget, which waits for the library.

**Authoring.**

```ts
widgets
  .barList(rows)
  .setFields({
    label: fields.enum("stage", dealStage.options, { label: "Stage" }),
    values: [
      fields.number("value", { label: "Value", displayVariant: inr }),
      fields.number("count", { label: "Deals", displayVariant: "integer" }),
    ],
  })
  .setMax(total)
  .onBarClick(
    linkTo(
      () => dealList,
      (row) => [row.stage],
    ),
  );
```

- `label` is one field, drawn as text; an enum draws its option label.
- `values` are number fields only, one or up to four. The first drives the fill.
  Every column beside a bar is a quantity in every product surveyed; a text or date
  column makes the row a record and the display a table, which exists.
- `setMax` sets the value a full bar stands for, so a fill is a share of a whole the
  resolver knows. Without it the largest row is the full bar. A printed percent is a
  number field the resolver fills; the widget computes no value.
- `onBarClick` is the list's row click. There are no row actions.
- `setTitle` names a bar list inside a widget group. A panel titles it otherwise.

The values are typed to number field builders and checked at emit, so a wrong kind
fails when the page is opened in development.

## Consequences

- The two dashboard tables become bar lists with no resolver change.
- The series contract exists before the chart library does. The bar chart widget adds
  an axis to the same input.
- The stat widget still takes preformatted strings. The bar list is the first widget
  that reads through fields; the stat can follow when number formatting moves to the
  client (gap 6).
- A bar cannot yet lead to a filtered list, because a link carries args and not search
  state. That is logged as a gap.
