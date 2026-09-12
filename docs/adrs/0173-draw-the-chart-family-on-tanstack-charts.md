# 0173. Draw the chart family on TanStack Charts

- Status: Superseded by [[0175]] (2026-09-12)
- Date: 2026-09-11

## Context

[[0172]] puts a chart on the widget node: a kind from the `Charts` registry, with
fields, data, and options. The web renderer needs a library to draw them, the
sparkline and the bar list included. Two drawing paths, one for the kinds with an
axis and one for the kinds without, would be two looks and two sets of rules.

The candidates were Recharts 3, the stable default under the shadcn chart wrappers,
and TanStack Charts, an alpha at 0.18.0 whose releases may break between minors.

The chart family has fixed needs, from the shipped dashboards of Stripe, Shopify,
Plausible, and Tremor:

- A legend outside the SVG, drawn with the design system, that toggles a series on
  click and highlights it on hover.
- Every tick, tooltip value, and legend value formatted through the field, so a
  currency axis reads as the currency column beside it.
- A time axis for date fields and a category axis for enum and text fields.
- A tooltip whose body is React, so it is coss components.
- Markers: a rule at a date with a label.
- Colours from the theme tokens in light and dark, with no colour on the wire.
- A click on a point, a bar, or a slice that reaches the host with the row.

A spike in the playground, `apps/playground/src/client/chart_spike.tsx`, tested each
need on TanStack Charts with no wrapper.

## Decision

**TanStack Charts draws the chart family.** The reasons, in order of weight:

1. A chart is a definition object: marks, scales, colour, gradients, and interactions
   as data that a renderer draws. That is Backlit's own shape. A chart kind on the
   wire maps to a definition with little glue. Recharts makes a chart a React tree,
   so the kind becomes a component that assembles components.
2. The same definition renders to a static SVG on the server and to canvas for large
   data. A non-web renderer and an agent can ask for a chart as an image from the
   same node.
3. Marks, scales, and interactions import by subpath. The library's own measurement
   puts a line, bar, or area chart at a third of the size of Recharts.

**What the spike proved.** Each need holds on the library's API:

- The legend is a design system toggle group outside the SVG. A click filters the
  rows of the series. A hover sets a mark state that dims the other series. The
  library's own legend is not used.
- Tick formatting is a function per axis. Intl formats the currency and the month.
- The time axis is `scaleUtc` from `d3-scale`, passed as the scale factory.
- The tooltip body is React through `renderTooltipBody`. Its chrome reads CSS
  variables that map onto the theme's popover tokens.
- A marker is a `ruleX` mark and a `text` mark.
- The palette is `var(--chart-1)` to `var(--chart-5)` mapped onto the library's
  variables in CSS, and the theme object takes `var()` strings for the foreground,
  the muted text, and the grid. Gradient stops resolve through `var()` too. Light and
  dark follow the root class with no code.
- `onSelect` returns the point with its datum.

**The alpha is pinned.** The dependency is an exact version. Backlit upgrades it on its
own schedule, reads the stability notes first, and runs the chart specs. A host never
depends on the library: the chart kinds are Backlit's, the definition is built inside
the chart component, and the wire carries fields and rows. A later move to another
library changes the chart components and nothing else.

**Where the library lives.** The chart components and the definition builders live in
`@backlit/ui`, beside the other blocks. The design system carries the chart chrome
that is markup: the legend, the tooltip body, the empty state. `d3-scale` is a
dependency of `@backlit/ui` for the time axis.

**Rules for every chart kind.**

- Colours are CSS. The theme defines one family of chart tokens, `--chart-1` onward,
  for light and dark, and maps them onto the variables the library reads from its
  host element, in the same stylesheet. A series takes the family by index. A host
  re-colours every chart by overriding the tokens in its own CSS, the way it re-themes
  a button. A chart never takes a tone, and no colour travels on the wire or through a
  component prop.
- Formatting comes from the field. A chart carries no format function on the wire.
- The legend is markup, not SVG, and is the same component on every kind.
- The tooltip body is the same component on every kind.
- A click on a mark reaches the host through the row's target, the bar list's
  pattern.

## Consequences

- `@tanstack/charts` at an exact version and `d3-scale` enter `@backlit/ui`.
- The spike stays in the playground until the first chart kind lands, then goes.
- Each chart kind is a separate record. It names its marks, its options, and what the
  spike did not test for it.
- The sparkline draws as a line over a faint area with no axis and no pointer. The bar
  list draws as horizontal bars with the label on the axis, the first value at the end
  of each bar, every value in the tooltip, and the click through `onSelect`. Its
  value columns and its header row go; the tooltip carries them.
- A breaking release of the library is absorbed inside the chart components. It does
  not reach the contract, the SDK, or a host.

## Superseded (2026-09-12)

A chart kind on the wire needs a fixed set of fields and options before the first kind
ships. TanStack Charts is a grammar and leaves that list to Backlit. Tremor has already
made the list, one flat prop list per chart kind, and draws it on Recharts.

[[0175]] replaces the library with Recharts and takes each kind's fields and options
from Tremor. The needs list and the rules for every chart kind in this record stand,
and are restated there.
