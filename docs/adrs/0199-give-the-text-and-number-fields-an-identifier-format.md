# 0199. Give the text and number fields an identifier format

- Status: Accepted; amends [[0165]] and [[0166]]
- Date: 2026-09-23

## Context

Every resource has a value a person copies and compares by eye: a UUID, a ULID, an
integer primary key, an order number such as `ORD-1042`, a SKU, an API key. The text
field shows it as plain text, so it reads the same as a name. A person selects it with
the mouse to copy it, and a long UUID wraps in a cell.

The value is a string or a number on the wire, and each stays what it is. No data
changes, so [[0001]] gives no kind. [[0165]] puts what a string is on the format of the
text field, and [[0166]] puts what a number is on the format of the number field. An
identifier is what the value is, the same as an email or a currency.

The text field alone does not cover an integer key. The resource record type comes
from each field's value type, so `fields.text('id')` makes the record say `id: string`.
An ORM row with `id: number` then fails the row check on every block, which is the
case [[0198]] opened.

## Decision

**Format.** `identifier` is added to the text formats and to the number formats.

```ts
export interface TextFormats {
  email: 'email'
  url: 'url'
  phone: 'phone'
  markdown: 'markdown'
  identifier: 'identifier'
}
```

```ts
export interface NumberFormats {
  integer: { format: 'integer' }
  identifier: { format: 'identifier' }
  percent: { format: 'percent'; decimals?: number }
  currency: { format: 'currency'; currency?: string; decimals?: number }
  progress: { format: 'progress'; max?: number }
}
```

```ts
fields.text('sku', { label: 'SKU', format: 'identifier' })
fields.number('id', { label: 'ID', format: 'identifier' })
```

**Display.** The display primitive draws the value in a monospace font and adds a copy
control. The copy writes the wire value to the clipboard, never the drawn text. A
number draws its digits as they are: no locale grouping, because `1,042` is not the
key, and no fraction. How a long value is cut and how the full value is shown on hover
is the renderer's decision. The copy control is one component that both primitives
draw.

**Input.** The text input derives a single-line input in a monospace font. The input
variant `textarea` still applies when it is set. The number input derives an integer
input with a step of one, in a monospace font.

**Remappers.** Unchanged. The text remappers read a string as it is and a finite number
as its string. The number remappers read a number.

**Filters.** Unchanged. The text filter filters the string. A number range filter on an
identifier has no use, and nothing refuses it in this record.

**Copy belongs to the format.** A person also copies an email or a URL. A `copyable`
option that applies to every text format is a later record, when a screen asks for it.
When it arrives, the identifier format sets it by default.

## Consequences

- An identifier is declared once on the resource and draws the same in a table, a
  datalist, a record list and a form.
- A ref that displays through an identifier field gets the monospace font and the copy
  control without a change.
- An integer primary key is a number identifier, so an ORM row with `id: number`
  passes the row check and needs no cast in the resolver.
- The wire is unchanged. An agent reads the string or the number as before.
- The two kinds share one format name. Each primitive handles its own kind, and the
  copy control is shared.
