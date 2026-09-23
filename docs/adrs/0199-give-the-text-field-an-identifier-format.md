# 0199. Give the text field an identifier format

- Status: Accepted; amends [[0165]]
- Date: 2026-09-23

## Context

Every resource has a value a person copies and compares by eye: a UUID, a ULID, an
integer primary key, an order number such as `ORD-1042`, a SKU, an API key. The text
field shows it as plain text, so it reads the same as a name. A person selects it with
the mouse to copy it, and a long UUID wraps in a cell.

The value is a string on the wire in every role. An integer key is a number in the
store, and the text remapper already reads a number as its string. No data changes, so
[[0001]] gives no kind. [[0165]] puts what a string is on the format of the text field.
An identifier is what the string is, the same as an email.

## Decision

**Format.** `identifier` is added to the text formats.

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
fields.text('id', { label: 'ID', format: 'identifier' })
fields.text('sku', { label: 'SKU', format: 'identifier' })
```

**Display.** The display primitive draws the value in a monospace font and adds a copy
control. The copy writes the wire value to the clipboard, never the drawn text. How a
long value is cut and how the full value is shown on hover is the renderer's decision.

**Input.** The input derives a single-line input in a monospace font. The input variant
`textarea` still applies when it is set.

**Remappers.** Unchanged. The display and the input remapper read a string as it is and
a finite number as its string.

**Filters.** Unchanged. The text filter filters the string.

**Copy belongs to the format.** A person also copies an email or a URL. A `copyable`
option that applies to every text format is a later record, when a screen asks for it.
When it arrives, the identifier format sets it by default.

## Consequences

- An identifier is declared once on the resource and draws the same in a table, a
  datalist, a record list and a form.
- A ref that displays through an identifier field gets the monospace font and the copy
  control without a change.
- An integer primary key is an identifier without a cast in the resolver.
- The wire is unchanged. An agent reads the string as before.
