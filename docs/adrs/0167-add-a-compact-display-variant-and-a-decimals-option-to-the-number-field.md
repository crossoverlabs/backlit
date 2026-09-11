# 0167. Add a compact display variant and a decimals option to the number field

- Status: Accepted; amends [[0166]]
- Date: 2026-09-11

## Context

[[0166]] put what a number is on `format` and left the number display variants empty.
Two ways of showing a number are still missing.

A dashboard tile shows 12.5k, not 12,480. Every stat in the CRM dashboard passes a
preformatted string because nothing can draw a compact figure. A compact figure is not
a format: a compact currency is still a currency.

Every rupee amount in the CRM demo shows `.00`. The locale decides the fraction digits
of a currency, two for INR, and the data holds whole rupees. A screen can also need the
opposite: a ledger that pins two decimals on every line, or a figure rounded to a whole
number. `Intl.NumberFormat` has one standard option for each case. `trailingZeroDisplay:
'stripIfInteger'` hides a fraction that is zero and keeps one that is not.
`maximumFractionDigits` rounds to a fixed number of digits.

## Decision

**Compact.** The number field gets one display variant, `compact`. It draws the figure
through the locale's compact notation with at most one decimal: 12,480 as 12.5K,
1,200,000 as 1.2M. It is valid with any format. A compact currency draws its symbol, a
compact percent its sign, and a compact progress draws both counts compact.

```ts
export interface NumberDisplayVariants {
  compact: 'compact'
}
```

**Decimals.** The formats whose value can carry a fraction get an optional `decimals`:
a plain number, a percent, and a currency. An integer and a progress count have no
fraction and do not take it. It is the number of fraction digits the display pins:
`decimals: 2` shows two on every value, `decimals: 0` rounds to a whole number.
Rounding is the Intl default, half away from zero. It sits flat on the field beside
the format's own options, as [[0166]] places them, and it is static: how a value is
shown is never read per record.

```ts
export interface NumberFormats {
  integer: { format: 'integer' }
  percent: { format: 'percent'; decimals?: number }
  currency: { format: 'currency'; currency?: string; decimals?: number }
  progress: { format: 'progress'; max?: number }
}

// A plain number: { format?: undefined; decimals?: number }
```

**Defaults without `decimals`.** A currency strips its fraction when the amount is
whole and keeps it otherwise: 1200 as ₹1,200, 1200.5 as ₹1,200.50, 412222.89 as
₹4,12,222.89. An integer and a progress count show no fraction. A percent shows at
most one decimal. A plain number shows the locale's default.

**Input.** The step derives from `decimals` when the field sets no `step`: one for zero
decimals, a hundredth for two. An integer steps by one as before.

**Wire.** Both are static and travel on the node. Neither is read per record. A
per-record callback that returns `decimals` fails at build.

## Consequences

- The stat widget can draw a compact figure once a later record gives it a field and a
  raw value. Until then a resolver still passes the string.
- The default for a whole currency amount changes from `$1,220.00` to `$1,220`. The
  renderer tests and the reference examples that show the old text change with it. A
  screen that wants `.00` on every line sets `decimals: 2`.
- CRM gap 30, currency without decimals, closes with no change to the CRM demo.
- The compact variant is the first number display variant. It shows the rule of
  [[0166]] holding: a format says what the number is, a variant says how it is shown,
  and the two compose.

## Not in this record

- A compact variant on the stat's sparkline axis.
- A rounding mode other than the Intl default.
- Significant-digit rounding.
