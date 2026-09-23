# 0201. Add a JSON field kind

- Status: Accepted; extends [[0001]] and [[0018]]; follows [[0084]], [[0165]] and
  [[0198]]
- Date: 2026-09-23

## Context

A record often carries a column of structured data with no fixed shape: metadata,
settings, a webhook payload, a provider response. The store gives it in one of two
shapes. Postgres `jsonb` and Prisma `Json` give an object. MySQL and SQLite give the
JSON text in a string column. Lucid gives an object when the column has a `consume`
hook and the text when it has none.

A text format was considered, the way [[0165]] made markdown a format. Markdown is a
string in every role. JSON is not: a tree display and an agent need the structure,
and a resolver would stringify every `jsonb` value by hand to fit a string. [[0001]]
adds a kind when the value has a different data structure. This one does.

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

The display role and the input role support the kind with no variants.

**Display.** The wire value is the JSON value itself. The remapper reads the value for
its shape, the way [[0198]] reads a date:

- An object, an array, a boolean, a finite number and `null` are the value.
- A string is JSON text and is parsed. A string that does not parse is a defect.
- `undefined` is `null`.
- Anything else is a defect.

The display primitive draws the value as a pretty-printed code block in a monospace
font. A collapsible tree is a later display variant.

**Input.** The wire value is the pretty-printed JSON text. The input primitive is a
textarea in a monospace font. The DOM owns the value ([[0088]], [[0152]]), so the form
submits the text. The action schema parses it, which is where [[0084]] puts
input-to-action transformation. Zod 4 gives `z.json()` for it. The input remapper
reads the raw value the same way the display remapper does, and then stringifies.

**Filters.** None. A filter on structured data is a later record, if one is needed.

## Consequences

- A `jsonb` column and a JSON text column reach the same wire value. The resolver
  writes no conversion.
- An agent reads the structure, not a string it must parse.
- The remapper registry and the primitive registry each gain two entries, one per
  role. A defect for a role that does not support the kind cannot occur, because both
  roles support it.
- A JSON scalar string stored in `jsonb`, such as `"hello"`, arrives as a string that
  does not parse and is reported. The resolver wraps it. This is accepted, because a
  parse that falls back to the raw string cannot tell `"123"` the text from `123` the
  number.
