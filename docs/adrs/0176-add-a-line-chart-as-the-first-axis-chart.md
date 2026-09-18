# 0176. Add a line chart as the first axis chart

- Status: Accepted; the first chart kind under [[0175]]; the component moved to the
  design system and the options extended by [[0190]]
- Date: 2026-09-12

## Context

The chart family of [[0172]] has two kinds: the sparkline, with no axis, and the bar
list, with a label axis and no scale to read. Neither shows a value over time. The
orders dashboard draws its revenue as a sparkline under the stat, which gives the
figure a shape but no reading. A viewer cannot tell which week was high or what the
high was.

[[0175]] sets the method for a new kind: take the Tremor component of the same name,
put each prop into the fields, into the options, or out by rule, and ship the few
options a demo uses.

## Decision

Add a `line` chart. It follows Tremor's `LineChart`.

**Where each Tremor prop went.**

| Tremor prop | Backlit place |
| --- | --- |
| `data` | `data`: the rows, remapped through the fields |
| `index` | `fields.x`: a date, enum, text, or number field |
| `categories` | `fields.series`: number fields, one line each |
| `showXAxis`, `showYAxis`, `showGridLines`, `showLegend` | `options`, with Tremor's defaults |
| `curveType` | `options`, without `natural` |
| `onValueChange` | `onClick(target)`: the row's `$click` and `targets` |
| `colors` | out: theme tokens by series index |
| `valueFormatter`, `allowDecimals` | out: the series field formats |
| `xAxisLabel`, `yAxisLabel` | out: the field labels |
| `customTooltip`, `tooltipCallback`, `noDataText` | out: the shared tooltip and empty state |
| `yAxisWidth`, `tickGap`, `enableLegendSlider`, `showAnimation`, `animationDuration` | out: renderer decisions |
| `showTooltip`, `startEndOnly`, `intervalType`, `connectNulls`, `autoMinValue`, `minValue`, `maxValue`, `legendPosition` | wait: no demo needs them |

**Authoring.**

```ts
widget()
  .setTitle('Revenue')
  .setDescription('Daily, this period')
  .setChart(
    charts
      .line(rows)
      .setFields({
        x: fields.date('day', { label: 'Day', precision: 'day' }),
        series: [
          fields.number('revenue', { label: 'Revenue', format: 'currency', currency: 'USD' }),
          fields.number('refunds', { label: 'Refunds', format: 'currency', currency: 'USD' }),
        ],
      })
      .setOptions({ curveType: 'monotone' })
      .onClick(linkTo(() => orderList, (row) => [row.day]))
  )
```

- `x` is one field. Each row is one point, in the order the rows come. The SDK sorts
  nothing. A date field's value is on the wire in its precision's format, and the tick
  draws through the field's display.
- `series` are number fields only, one or more. Each is a line in the theme's chart
  colour of its index. Every tick, tooltip value, and legend label comes from the
  field. A currency series makes a currency axis.
- `setOptions` takes `showXAxis`, `showYAxis`, `showGridLines`, `showLegend`, each
  true by default, and `curveType`, `linear` by default, or `monotone` or `step`. The
  node carries only the options set.
- `onClick` is the row click of [[0169]]. The target is hoisted once into `targets`
  and each row carries its args under `$click`. A click on a point navigates. A chart
  with no target is read-only.

The x field, at least one series, and the kind of every series are checked at emit, so
a wrong chart fails when the page is opened in development.

**Rendering.** The component builds a Recharts `LineChart` inside the design system's
chart container. It follows Tremor's look: a line of width two with no dots, a grid of
horizontal lines only, no axis lines, and small muted ticks. The legend draws above
the plot at the end, one dot and one label per series. The tooltip is a card with the
x value as its title and one row per series, formatted through the fields. A null
series value is a gap in the line. The chart has a fixed height the renderer sets. A
chart with no rows draws the empty state.

## Consequences

- `line` enters `Charts`, the SDK's `charts` factory, and the client's chart registry.
- The design system takes the shadcn chart wrapper, the container, the tooltip body,
  and the legend, restyled to its tokens. It is the chrome of every kind that follows.
- The orders dashboard in the playground draws its revenue as a line chart.
- The area chart and the bar chart take the same fields and the same options, plus
  what their Tremor components add. Each is its own record.
