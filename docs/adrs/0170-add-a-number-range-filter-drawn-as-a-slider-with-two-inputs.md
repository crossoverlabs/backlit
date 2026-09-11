# 0170. Add a number range filter drawn as a slider with two inputs

- Status: Accepted; a filter kind under [[0123]]; the URL spelling of [[0111]]
- Date: 2026-09-11

## Context

A property list filters by price, a lead list by budget and bedrooms, a sent issues
list by open rate. Each is a number between two ends, either end open. The filter kinds
are text, select, toggle, date range, and period. None holds a number, so the demos
had no range filter, and the CRM gap log proposed two text filters as the workaround.

The date range is the model: one value in the URL, `<from>..<to>`, parsed to an object
with at least one end, and a control with one input per end.

## Decision

**A `number-range` filter kind.** The declaration carries the scale:

```ts
filters.numberRange('price', { min: 0, max: 50_000_000, step: 100_000 })
```

- `min` and `max` are required. A slider has no meaning without a scale, and a bound is
  what tells a parse that a value is wrong. `min` must be below `max`, and `step`, when
  given, must be above zero. Anything else throws at declaration.
- The URL value is `<from>..<to>`, the date range's spelling. Either side is open, so
  `..500000` means up to, and `1000000..` means from. A side is a plain decimal number.
- The parsed value is `{ from?: number; to?: number }` with at least one side. The
  whole value is dropped when a written side is not a number, when both sides are
  empty, when the ends are reversed, or when a side is outside the bounds, the way the
  select drops an unknown option.
- `STRINGIFY` writes the parsed value back, with an open side empty, and nothing when
  both sides are open ([[0169]]).

**The control is a slider with two inputs.** A thumb per end on one track, with a
number input per end under it, so a value that is hard to hit with a thumb can be
typed. A thumb at `min` or at `max` writes that side open. A typed value is clamped to
the bounds before it is written, so the control never writes what the parse drops.

The slider is the coss slider over Base UI, vendored into the design system as the
other components are ([[0040]]).

**The node** is the base of every filter plus the scale:

```ts
export type NumberRangeFilter = FilterBase & {
  kind: 'number-range'
  min: number
  max: number
  step?: number
}
```

## Consequences

- The CRM price, budget, and bedrooms filters and the newsletter rate buckets are one
  declaration each. CRM gap 3 and newsletter gap 24 close.
- A range needs a known scale. A screen that cannot name one has no filter of this
  kind. A bound that grows over time, a price ceiling, is the resolver's to raise.
- A link to a filtered list ([[0169]]) writes the parsed object and never a spelling.
- The design system gains a slider, available to every later control.

## Not in this record

- A format for the printed numbers, such as a currency.
- A scale other than linear.
- A histogram above the track.
