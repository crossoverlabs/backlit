# 0175. Draw the chart family on Recharts with Tremor as the model

- Status: Accepted; supersedes [[0173]]; [[0190]] amends the library location and the bar list
- Date: 2026-09-12

## Context

[[0173]] picked TanStack Charts to draw the chart family of [[0172]]. Its first reason
was that a chart there is a definition object of marks and scales, the shape Backlit
puts on the wire. The spike proved the library can draw each need.

The problem is one level up. A chart kind on the wire needs a small, fixed set of
fields and options, and the SDK needs to know that set before the first kind ships.
TanStack Charts is a grammar. It gives marks, scales, and channels, and leaves every
question of which options a line chart has to Backlit. To answer it, Backlit would
have to list each chart kind and each variation of it on its own, with no source to
check against.

A high-level chart library has already made that list. Tremor gives each chart kind
one component with one flat prop list, derived from the dashboards [[0173]] names:
Stripe, Shopify, and Plausible. The list is finite and documented. Tremor draws on
Recharts, so Recharts is known to render every option in the list. Recharts 3 is
stable, and the shadcn chart wrapper over it gives a container, a tooltip body, and a
legend in the design system's own tokens.

## Decision

**Recharts draws the chart family.** Tremor's chart components are the model for what
each chart kind takes. Tremor's look is the model for how each chart draws.

**The option list of a chart kind comes from Tremor.** For each kind, the props of the
Tremor component of the same name are the source. Each prop goes to one of three places:

- The fields of the kind. `data` is the rows, `index` is the axis field, `categories`
  are the series fields.
- The options of the kind, on the wire, with the prop's name and the prop's default.
- Removed, because a rule of Backlit decides it. `colors`, `valueFormatter`,
  `allowDecimals`, `xAxisLabel`, `yAxisLabel`, `customTooltip`, `noDataText`, and
  every prop in pixels are removed: the theme, the field, and the renderer decide them.
  `onValueChange` is the click target of the row ([[0157]], [[0169]]).

The record of each chart kind carries this table. An option not in Tremor's list stays
out until a Backlit dashboard needs it. When it does, the shadcn chart gallery is the
second source, and the option names what the data means, never how a mark looks: a
prior period, a marker at a date, a threshold. No option on the wire names a dash, a
colour, or a width.

**This iteration keeps the list short.** Nobody asks for every option today. The first
kinds ship with the fields and the few options a dashboard in the demo apps uses. The
rest of Tremor's list is known and waits.

**The look follows Tremor.** Thin lines, no axis lines, a horizontal grid only, small
muted tick text, a legend of dots and labels outside the plot, and a tooltip card with
one row per series. All of it draws with the theme's tokens, so it reads as the rest of
the design system and not as Tremor.

**The rules of [[0173]] stand.** Colours are CSS tokens by series index, and no colour
travels on the wire. Formatting comes from the field. The legend is markup and the same
component on every kind. The tooltip body is the same component on every kind, and a
host replaces it through the chart registry, not through the wire. A click on a mark
reaches the host through the row's target.

**Where the library lives.** The chart components live in `@backlit/ui`, beside the
other blocks. The shadcn chart wrapper is vendored into the design system, since the
coss library has no chart component, and restyled to the design system's tokens.
A host never depends on Recharts: the chart kinds are Backlit's, the Recharts tree is
assembled inside the chart component, and the wire carries fields, rows, and options.

## Consequences

- `recharts` enters `@backlit/ui`. `@tanstack/charts` and `d3-scale` leave it, and the
  chart spike leaves the playground.
- The sparkline and the bar list are redrawn on Recharts with no change to their nodes.
- [[0173]] is superseded. Its needs list and its rules for every chart kind stand, and
  are restated here. Its reasons for the library do not: a chart is no longer a
  definition object, and no static SVG or canvas comes from the node.
- Each chart kind is a separate record. It names the Tremor component it follows, the
  table of where each prop went, and the options this iteration ships.
- The line chart is the first kind after the bar list, and its record sets the pattern.
