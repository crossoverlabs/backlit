# 0166. Give the number field a format with flat options

- Status: Accepted; amends the number parts of [[0119]] and [[0132]]; follows [[0158]]
  and [[0165]]
- Date: 2026-09-11

## Context

The number field carries integer, decimal, currency, and percent as display variants.
A currency amount and a ratio are not ways of showing a number. They say what the
number is. [[0165]] moved email, URL, and phone out of the text display variants for
this reason. Currency in the number display variants is the same mistake.

The currency variant is an object with a `kind` and a code, and the node carries the
object as authored: `displayVariant: { kind: 'currency', currency: 'INR' }`. The kind
exists only to tell the object apart from the string variants. The date field shows
the simpler shape: `precision` is a string, and its options `timeZone`, `min`, `max`,
and `minuteStep` sit beside it on the field ([[0158]]).

The newsletter demo needs a count against a total: sent of recipients, rows added of
rows total, batches done of batches total. That is a number with one parameter, the
total, which is fixed for every record or differs per record. It is the currency case
with a different parameter.

## Decision

**Format.** The number field gets an optional `format`. It says what the number is.
Each format has its own options, flat on the field, and the type is a union on
`format` so an option is accepted only with its format.

```ts
export type NumberFormats = {
  integer: { format: 'integer' }
  percent: { format: 'percent' }
  currency: { format: 'currency'; currency?: string }
  progress: { format: 'progress'; max?: number }
}

export type NumberFormat = keyof NumberFormats

export type NumberField = FieldBase &
  GetFieldRoleOptionsFor<'number'> & {
    kind: 'number'
    step?: number
  } & ({ format?: undefined } | NumberFormats[NumberFormat])
```

| Format     | The number is                       | Options                            |
| ---------- | ----------------------------------- | ---------------------------------- |
| none       | a plain decimal number              |                                    |
| `integer`  | a whole count                       |                                    |
| `percent`  | a ratio of one                      |                                    |
| `currency` | an amount of money                  | `currency`, the ISO 4217 code      |
| `progress` | a count against a total             | `max`, the total                   |

Integer, decimal, currency, and percent leave the number display variants. The
variants become `never`. The first real display variant, a compact figure such as
12.4k, is a later record and applies to any format.

**Options travel by the presence rule of [[0132]].** A static option sits on the node
once. An option resolved per record is absent from the node, and each value carries it
beside the number. The per-record callback returns field options, not a variant
object:

```ts
fields.number('price', { label: 'Price', format: 'currency', currency: 'INR' })

fields
  .number('amount', { label: 'Amount', format: 'currency' })
  .configure((row) => ({ currency: row.currency }))

fields
  .number('sent', { label: 'Sent', format: 'progress' })
  .configure((row) => ({ max: row.total }))
```

The value shapes are named by their format:

```ts
export type CurrencyFormatValue = { value: number; currency: string }
export type ProgressFormatValue = { value: number; max: number }
```

A per-record option for a format the field does not declare is a defect: reported,
and the value left out. A callback never returns a format, because a format is a
stable identifier and swapping it is static configuration.

**Display.** The number display reads an option from the node first and from the
value when the node has none. A currency draws through the locale with its code. A
percent draws the ratio as a percentage with one decimal at most. An integer draws with
no fraction. A progress draws a bar whose fill is value over max, one neutral tint as
the bar list uses, and beside it the text "4,200 of 12,480 · 34%". Both counts draw as
integers through the locale, and the percentage has no decimal. A value above the max
fills the bar and shows the numbers as they are. A progress with no max, static or per
record, draws the count alone with no bar.

**Input.** The input derives what it can from the format. An integer gets a step of
one. Every other format edits the number as it is on the wire: a percent as its ratio,
a currency as its amount, a progress as its count. An input in percent units and a
currency input with a code adornment are later decisions. `step` stays as the
refinement it is today.

**Filters.** The number range filter does not exist. When it arrives, it reads the
format the same way the display does.

## Consequences

- The number field follows the text field and the date field: what the value is on
  the field, how it is shown in the display variant, the input derived from the first.
- `kind` leaves the wire for currency. The node carries `format: 'currency'` and
  `currency: 'INR'` as two flat properties.
- `displayVariant: { kind: 'currency', currency }` and `displayVariant: 'percent' |
  'integer' | 'decimal'` become `format` in every demo, the playground, the reference
  docs, and the field docblocks. The demos use static currency only.
- The per-record callback type on the number builder widens from the currency code to
  the options of every format that has them.
- A progress is not a widget and not a block. It lands wherever a number field is
  drawn: a table cell, a datalist line, a list position, and the stat once a later
  record gives the stat a field and a raw value.
- The wire shape for a per-record currency does not change.

## Not in this record

- A bar for a percent.
- A tone or a threshold on the progress bar.
- A compact display variant.
- A stat widget that takes a field and a raw value.
