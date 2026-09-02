# 0144. Write conditions as a typed tree, not expression strings

- Status: Accepted in part; replaces the condition shape of [[0082]], while [[0149]] replaces this ADR's protocol shape and [[0150]] replaces its SDK sketch
- Date: 2026-08-19

## Context

Forms need conditions at every level: a section, a panel, a run of fields,
one field. Production systems split two ways. FormKit and SurveyJS embed
expression strings (`$get(drink).value`, `age({birthdate}) >= 21`) and must
ship a parser and a function runtime in every client. JSON Forms keeps
static data but cannot compare two fields, and multi-field logic collapses
into combinatorial `oneOf` tables. The path-to-value map of [[0082]] cannot
express negation, ordered comparison, or a field-to-field test.

## Decision

A condition is a typed tree on the wire:

```ts
type Comparison =
  | { path: string; op: 'eq' | 'neq' | 'in' | 'notIn' | 'gt' | 'gte' | 'lt' | 'lte'; value: unknown }
  | { path: string; op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'; ref: string }
  | { path: string; op: 'truthy' }

type Condition =
  | Comparison
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { some: { path: string; where: Condition } }
```

The right side of a comparison has two sources and no more: a literal the
server froze at render time, or `ref` — another current-form-data path the
client reads.
The client never computes a right side. A condition that needs computation
belongs in a zone.

Literals are wire-shape values. The SDK converts each literal through the
field's remapper at emit, so both sides of a comparison meet in the same
shape.

The SDK builds conditions on the form, where the action's input types the
paths: `formBuilder.when('accountType', 'company')`,
`formBuilder.when('age', '<', 18)`,
`formBuilder.whenField('endDate', '<', 'startDate')`,
`formBuilder.whenAnyOf('lines.isGift', true)`. The built condition attaches
to any in-form node through `revealWhen()` and `enableWhen()`. Type safety
lives where the condition is built, not where it attaches.

`reveal` and `enable` are two independent optional properties on every
in-form node, including one field. Inside a repeater row, paths read
against the row. Negation is `not` in the grammar; there is no negated
flag. `some` is specified now and shipped later.

Conditions are presentation. Validation stays with the action ([[0083]]).
Reveal is not access control: the producer must omit data a user must not
receive.

## Consequences

- Clients evaluate with a small tree walk. No parser, no function registry,
  no code shipped as data.
- A wrong path or a mistyped value fails compilation, not a user session.
- Arithmetic, date math, and aggregation are unrepresentable on purpose.
  Those conditions move to a zone and pay one request.
- A new operator is a protocol change, not a new string convention.
- The status of [[0082]] needs a superseded note for its condition shape.
