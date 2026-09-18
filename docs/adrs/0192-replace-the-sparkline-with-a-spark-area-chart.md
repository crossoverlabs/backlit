# 0192. Replace the sparkline with a spark area chart

- Status: Accepted; amends the sparkline of [[0172]]; a chart kind under [[0175]] and
  [[0190]]
- Date: 2026-09-18

## Context

The `sparkline` kind of [[0172]] takes a list of numbers and a label, and it has no
field. It is the one chart kind that does not have the form of the others: rows that
are read through fields, and options. It drew on TanStack Charts, which [[0175]]
removes.

Tremor has three spark charts: `SparkAreaChart`, `SparkLineChart`, and `SparkBarChart`.
One kind with the name `sparkline` cannot become the three.

## Decision

Remove the `sparkline` kind. Add a `spark-area` chart. It follows the `SparkAreaChart`
of Tremor.

**Where each Tremor prop went.**

| Tremor prop | Backlit place |
| --- | --- |
| `data` | `data`: the rows, remapped through the fields |
| `index` | `fields.x`: one field |
| `categories` | `fields.series`: number fields, one area each |
| `fill`, `curveType`, `autoMinValue`, `minValue`, `maxValue`, `connectNulls` | `options`, with the defaults of Tremor |
| `colors` | out: theme tokens by series index |
| `type` | out: a spark chart has no legend and no axis with which to read stacked series |

**Authoring.**

```ts
widget()
  .setStat({ value: 4504, field: active })
  .setChart(
    charts
      .sparkArea(activeByDay)
      .setFields({ x: fields.date('day', { precision: 'day' }), series: active })
      .setOptions({ autoMinValue: true })
  )
  .setCaption('Last 30 days')
```

- The fields are those of the line chart: `x` is one field, and `series` is one number
  field or more. The SDK sorts nothing.
- The `label` of the sparkline is gone. The `caption` of the widget holds that text.
- There is no short form for a list of numbers. One form for each chart kind is of
  more value than the shorter call.
- The chart has no `onClick`. It takes no pointer events.

The x field, at least one series, and the kind of each series are checked at emit.

**Rendering.** The chart fills the width of the widget. It draws no text, so the names
of the series are its accessible name. Fewer than two rows draw nothing.

## Consequences

- `sparkline` leaves `Charts`, the SDK, and the client. `spark-area` enters them. This
  is a breaking change for each app that calls `charts.sparkline()`.
- `SparkLineChart` and `SparkBarChart` each get their own kind and their own record
  when a dashboard needs them.
