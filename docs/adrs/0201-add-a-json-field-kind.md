# 0201. Add a JSON field kind

- Status: Accepted; extends [[0001]] and [[0018]]; follows [[0084]] and [[0165]]
- Date: 2026-09-23

## Context

A record often carries a column of structured data with no fixed shape: metadata,
settings, a webhook payload, a provider response. The store gives it in one of two
shapes. Postgres `jsonb` and Prisma `Json` give an object. MySQL and SQLite give the
JSON text in a string column. Lucid gives an object when the column has a `consume`
hook and the text when it has none.

A text format was considered, the way [[0165]] made markdown a format. A text field
types its record value as `string`, so a `jsonb` column that an ORM gives as an
object fails the row check of every block. The kind is what lets the record hold an
object or a string.

The wire value was a separate choice. Sending the parsed structure lets an agent
read it with no parse. Sending the text gives one shape in both roles, no parse on
the server, and a display of text that does not parse. The text was chosen.

## Decision

**Kind.** `json` is added to the field registry.

```ts
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

export type JsonField = FieldBase &
  GetFieldRoleOptionsFor<'json'> & {
    kind: 'json'
  }
```

```ts
fields.json('metadata', { label: 'Metadata' })
```

The display role and the input role support the kind with no variants. `JsonValue`
types what a record gives the field. It is not the wire value.

**Wire value.** The wire value is the JSON text in both roles. The remapper never
parses:

- A string passes as it is.
- Any other value is stringified. The display remapper writes it with no indent.
  The input remapper writes it with an indent of two, because the textarea shows
  the text as it is.
- `null` and `undefined` are `null`.
- A value that `JSON.stringify` cannot write, a function, a non-finite number or a
  circular object, is a defect.

**Display.** The display primitive parses the text and draws it pretty-printed in a
code block. Text that does not parse is drawn as it is. A collapsible tree is a later
display variant.

**Input.** The input primitive is a textarea in a monospace font. The DOM owns the
value ([[0088]], [[0152]]), so the form submits the text. The action schema parses
it, which is where [[0084]] puts input-to-action transformation, and reports a text
that does not parse as an issue.

**Filters.** None. A filter on structured data is a later record, if one is needed.

## Consequences

- A `jsonb` column and a JSON text column reach the wire as text. The resolver
  writes no conversion.
- An agent reads JSON text inside the JSON response, escaped, and parses it when it
  needs the structure.
- Text that does not parse is not a defect. The server does not read it, and the
  display shows it as it is.
- The remapper registry and the primitive registry each gain two entries, one per
  role.
