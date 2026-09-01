# 0148. Fill fields through lookups, declared from either side

- Status: Accepted
- Date: 2026-08-19

## Context

Most dependent behavior in a form is smaller than a zone: an option list
that follows another value (country to state), values a registry proposes
(a tax id brings the legal name), a pick that prices a line. The
structure never changes — fields keep their place; only their options or
their proposed values arrive late. A zone re-produces content for this
and pays a content swap for what is a data fetch ([[0146]]). Ref inputs
already ask lookups on demand ([[0099]]); the mechanism generalizes.

## Decision

One mechanism: a lookup edge. `needs` names the current-form-data paths that
parameterize the lookup and trigger it. The answer either fills an
option input's options through a `value`/`label` mapping, or writes
lookup fields into fields' values.

The edge is declared from either side, and both spellings behave the
same — the author picks the one that reads best:

```ts
// Source side: my value fills others.
fields.text('panNumber').fillsVia(taxpayersLookup, { legalName: 'legalName' })

// Target side: I am filled when the others have values.
fields.enum('state').filledVia(statesLookup, { value: 'code', label: 'name', needs: ['country'] })
fields.text('companyName').filledVia(taxpayersLookup, { field: 'legalName', needs: ['taxId'] })
```

A `fillsVia` source's own value is a need. Lookups declare parameters the
way actions and views declare params; the search query stays beside them,
so a typeahead and a closed select are one declaration and two input
variants.

The compile checks sit where they always sit: form paths against the
action's input at the form binding ([[0083]]); `value`, `label`, and
lookup field names against the lookup's declared fields; the lookup
field's declared value type against the schema's type at the target.

The rules, per effect:

- The lookup runs when every needed path holds a value and one of them
  changes. Discrete inputs trigger on change, text on blur. Answers apply
  last-wins per edge. A concealed owner makes no call.
- Options: an empty answer leaves the field visible with no options. A
  needed change sets the field to its empty value immediately — the same
  cascade-clear, with the same clause, as [[0146]].
- Values: the first record's mapped fields write once. The user may edit
  what was written; only the next answer overwrites it. No record writes
  nothing and clears nothing.

Inside a repeater, needs and targets read against the row ([[0147]]).
The client sends the row's values; no row index reaches the wire.

## Consequences

- Cascades and per-row lookups need no zones and no bespoke endpoints.
- Only declared lookup fields travel, so a record's other columns stay
  server-side.
- One edge has two spellings; an author declares it on one side, not
  both.
- Zones keep what only re-produced content can do: structure and
  computed display ([[0146]]).
