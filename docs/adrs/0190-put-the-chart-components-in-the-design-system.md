# 0190. Put the chart components in the design system

- Status: Accepted; amends the library location and the bar list of [[0175]]
- Date: 2026-09-18

## Context

[[0175]] puts the chart components in `@backlit/ui` and only the shadcn chart wrapper
in the design system. The result is that a chart is the one visual component of
Backlit that is not in the design system. It has no story, a host cannot use it
without a chart node, and its props are the node.

[[0175]] also lists the Tremor props that a rule of Backlit removes. That list is
correct for the wire. It is not correct for a component. A component that knows no
field cannot format a value or name an axis unless a prop gives it the formatter and
the label.

[[0175]] says that the bar list is redrawn on Recharts. Recharts has no bar list
component. The Tremor `BarList` does not use Recharts. It draws each bar as an element
with a width in percent.

## Decision

**The chart components are in the design system.** They are in
`packages/shadcn-design-system`, behind the `./charts` entry, together with the shadcn
chart wrapper. `recharts` is a dependency of the design system only.

**A chart component is a standard React component.** It takes plain data and props. It
knows no node, no field, no target, and no fetch. Each component has a story.

**`@backlit/ui` connects a chart node to its component.** For each chart kind it
changes the fields into `index`, `categories`, `valueFormatter`, and the axis labels,
changes the row target into `onValueChange`, and gives the pending state of [[0186]].
It draws nothing itself.

**The props of a component follow the Tremor component of the same name.** The names,
the types, and the defaults are those of Tremor. A component does not take these props:

- `colors`. The colour of a series is the theme token `--chart-N` of its index.
- `customTooltip` and `tooltipCallback`. The tooltip body is one component for all
  charts.
- `yAxisWidth`, `tickGap`, `barCategoryGap`, and each other prop in pixels. The
  component measures and decides them.
- `enableLegendSlider`, `showAnimation`, and `animationDuration`. The component
  decides them. The charts draw their marks in 500 ms when they enter, and with reduced
  motion they do not move.

Each component adds one prop that Tremor does not have: `pending`, a boolean, which
gives the chart the pending look of [[0186]].

**The charts have their own tokens.** A theme gives `--chart-1` to `--chart-10` for the
series, by index. The eleventh series takes the first token again. The order of the
default theme keeps each colour apart from the next one for a person with a colour
vision deficiency. A theme also gives `--chart-foreground` for the tick text and the
legend text, `--chart-label` for the axis labels, `--chart-grid`, `--chart-cursor`,
`--chart-bar-opacity`, and `--chart-bar-hover-opacity`. A bar that has text on it draws
in its series colour at this strength. A component uses only these tokens for its
parts. The tooltip is a popover and uses the popover tokens.

**A chart part takes a token number and not a colour.** A bar of the `BarList` has an
optional `color` from 1 to 10, which is the number of a series colour token. On the
wire a row of a bar list has `$color` with the same number, and the SDK sets it with
`setColor()`. The theme decides the colour, so the rule of [[0175]] stays: no colour
value is on the wire.

**The first set has four components.**

`LineChart` takes `data`, `index`, `categories`, `valueFormatter`, `xAxisLabel`,
`yAxisLabel`, `showXAxis`, `showYAxis`, `showGridLines`, `showLegend`, `showTooltip`,
`startEndOnly`, `intervalType`, `autoMinValue`, `minValue`, `maxValue`,
`allowDecimals`, `connectNulls`, `curveType`, `onValueChange`, and `pending`.

`SparkAreaChart` takes `data`, `index`, `categories`, `fill`, `curveType`,
`autoMinValue`, `minValue`, `maxValue`, `connectNulls`, and `pending`. It does not take
`type`, because a spark chart has no legend and no axis with which to read stacked
series.

`BarList` takes `data`, `valueFormatter`, `sortOrder`, `onValueChange`, and `pending`.
An item of `data` has a `name`, a `value`, and an optional `key` and `href`. The
component draws with elements and does not use Recharts, as the Tremor component does.

`CategoryBar` takes `values`, `marker`, `showLabels`, and `pending`, and the three props
of [[0191]]. The component draws with elements and does not use Recharts.

The area chart, the donut chart, and the other spark charts are not in the first set,
because no dashboard needs them. Each one gets its record when a dashboard does.

**The options of the wire follow the component. The fields keep the chart words.** An
option of a chart node has the name and the default of the component prop. The fields
do not take the names `index` and `categories` of Tremor. They are `x` and `series`
for an axis chart, `label` and `value` for the bar list, and `values` for the category
bar, because these are the words that most chart libraries use. `@backlit/ui` changes
them into the props. The rule of [[0175]] for the wire does not change: no colour, no
formatter, no axis label, and no pixel value is on the wire. `@backlit/ui` makes these
from the theme and from the fields.

## Consequences

- `chart.tsx` moves from `packages/ui/src/charts` to the design system. `recharts` and
  `@tanstack/charts` leave `@backlit/ui`.
- The line chart of [[0176]] becomes two parts: the `LineChart` component, and the
  connection in `@backlit/ui`. Its node gets the options that the component adds.
- The sparkline is redrawn as `SparkAreaChart`, and the bar list as `BarList`. Their
  nodes and their SDK builders change so that their names follow the component props.
- A host can use a chart component without a chart node.
- The sentence of [[0175]] that the bar list is redrawn on Recharts does not apply.
