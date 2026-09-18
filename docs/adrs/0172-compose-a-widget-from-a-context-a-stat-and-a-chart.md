# 0172. Compose a widget from a context, a stat, and a chart

- Status: Accepted; amends [[0058]] and [[0164]]; applies [[0018]], [[0020]], [[0031]],
  and [[0074]] to charts; closes newsletter gap 8; the sparkline replaced by [[0192]]
- Date: 2026-09-11

## Context

[[0058]] defines a widget as a block with no slots that holds its own data, and makes
`stat` the first kind. [[0164]] adds `bar-list` as the second and names the chart
widgets to come: bar, donut, line. Each kind was to carry its own title and its own
data.

The cards that shipped dashboards draw show a different structure. A stat card carries
a label, a value, a change from a prior period, and a footer that reads the trend. A
chart card carries a title, a line that says what the series shows, the chart, a
footer that reads the trend with a tone, and a caption with the range. A KPI card
carries a value and a chart together. The same texts appear around every kind, and
they belong to the data: the trend is computed from the series, and the caption is its
range. A panel cannot hold them, since a panel with two charts has one footer. An
agent that reads the node needs them beside the rows.

Three facts follow. The context around a widget is the widget's own data, not the
chrome of its container. A stat and a chart appear alone and together. A chart kind
has options and data of its own, and a host adds chart kinds, not widget kinds.

## Decision

**One widget kind.** A widget is a context with a stat, a chart, or both. The SDK
refuses a widget with neither at build.

```ts
export type WidgetNode = {
  kind: 'widget'
  /** Names the widget. Drawn wherever the widget draws. */
  title?: string
  titleIcon?: string
  /** A neutral line under the title: what the data shows, over what window. */
  description?: string
  /** The reading of the data: a trend, a comparison. The tone colours it. */
  footnote?: string
  footnoteIcon?: string
  footnoteTone?: Tone
  /** A muted line under the footnote: the range, an exclusion. */
  caption?: string
  stat?: Stat
  chart?: Chart
}
```

The context is flat, as [[0095]] asks. The stat and the chart nest because each has
required members and must be unwritable without them, the reason the stat's `points`
nested in [[0058]]. Both are data. A widget still has no slots and admits no zone.

**The stat.** A number, the field that formats it, and how it changed.

```ts
export type Stat = {
  value: number
  /** The number field that formats the value, the prior, and the change. */
  field: NumberField
  prior?: number
  /**
   * How the renderer states the change from the prior. `absolute` is the
   * difference drawn through the field. `percent` is the change as a percent
   * of the prior, whatever the field.
   */
  delta: 'percent' | 'absolute'
  tone?: Tone
  description?: string
  descriptionIcon?: string
}
```

The value is a number, not a formatted string. The renderer formats the value, the
prior, and the change through the field, so a compact currency stays a compact
currency in every place and locale. `delta` is always on the node; the builder writes
`absolute` when the author sets nothing. The renderer reads `delta` and never infers
the form from the field. A prior of zero has no percent, and the renderer draws no
change for it. The sign of a change is not a meaning: churn going up is bad. The author
sets the tone.

**The chart.** A registry of chart kinds, keyed by `kind`, augmented the way
`Fields` and `Blocks` are ([[0018]]):

```ts
export interface Charts {
  'sparkline': SparklineChart
  'bar-list': BarListChart
}

export type Chart = Charts[keyof Charts]
```

A chart is not a block. It does not enter `Blocks`, and nothing renders it through
`BacklitNode`. This record moves the two chart shapes that exist. The stat's `points`
become the `sparkline` kind: raw values, no fields, since it draws no axis, no tooltip,
and no legend. The bar list becomes the `bar-list` kind with the fields, the data, the
`max`, and the targets of [[0164]], and loses its title, which is now the widget's.
Every kind that draws an axis, a tooltip, or a legend takes its series through fields,
one label field and number fields, because the renderer formats values the author never
sent: the ticks, the shares, the sums. The kinds to add, and the options each takes,
are a separate record.

**Authoring.** Everything goes through setters, the panel's shape: the context, the
stat, and the chart.

```ts
widget()
  .setStat({ value: 12_480, field: subscribers, prior: 11_900, delta: 'percent', tone: 'success' })
  .setChart(charts.line(rows).setFields({ label: week, values: [subscribers] }))
  .setTitle('Subscribers', { icon: 'customers' })
  .setDescription('Last 30 days')
  .setFootnote('Trending up this month', { icon: 'trending-up', tone: 'success' })
  .setCaption('Compared with the 30 days before')
```

`setStat` takes an object that mirrors the stat on the wire, with the field as a
builder. A stat is one number and one field, so an object is its honest shape. `value`
and `field` are required. The widget's build converts the field to its node and runs
the field's remapper over the value and the prior, so a numeric string from the
database coerces and a bad value reports a defect. A currency field must carry its
code, since a stat has no row to read a per-record currency from; one without it
refuses at build.

`setChart` takes a builder, since a chart has rows to remap and a click to decorate.
`charts` is the factory of chart kinds, one builder each, and each takes its rows
first so `setFields` and a click know the row type ([[0127]]). Each setter replaces on
a second call. `widgets.stat` and `widgets.barList` go. `widgets.group` stays.

**Extension.** A host adds a chart kind through the seam of [[0074]], one entry per
side:

- Contract: merge the kind into `Charts`.
- Server: a builder with `[TO_NODE]`. The widget takes any `Nodeable<Chart>`, so the
  builder needs no registration. `ChartsFactory` is macroable for the `charts.gauge()`
  spelling, and the macro is checked against the factory's augmentation.
- Client: a `charts` registry on `BacklitClientExtension` and on the provider, keyed by
  kind, layered as `primitives` and `blocks` are ([[0020]]). The widget block looks the
  kind up there.
- Fallback: a kind the client cannot draw renders the registry fallback in the chart's
  place, naming the kind and the extensions present ([[0031]]). The context and the
  stat draw as normal.

**Rendering.** The arrangement of the stat and the chart is the renderer's: a value beside a
sparkline, a value above a chart with an axis, the context as the head and the foot of
a tile or a card. A widget alone in a panel with no panel title draws its context as
the card's header and footer. In a group, each widget draws its own. Whether a group
is one strip or a row of cards is the group's drawing. None of it travels.

## Consequences

- [[0058]] no longer lists widget kinds. The `Widgets` registry goes. `Widget` is
  `WidgetNode`, and the group slot is `WidgetNode | ZoneNode`. A host that merged a
  widget kind moves it to `Charts`.
- [[0164]] stands for the bar list's fields, fill, values, and click. Only its place in
  the tree changes.
- The CRM and newsletter demos rewrite each `widgets.stat` and `widgets.barList` call.
  The value becomes a number with a field. The preformatted strings of [[0058]] go, and
  the locale trade recorded there is undone.
- Newsletter gap 8 closes: a stat with a numeric value, a prior, and a
  renderer-computed change.
- The panel keeps its title, description, badge, footnote, actions, and filters. It
  names and frames a bounded set. A widget's context names the widget.
- The playground, the reference docs, and the docblocks change with the builders.
- The chart kinds beyond `sparkline` and `bar-list`, their options, and the chart
  library are separate records.
