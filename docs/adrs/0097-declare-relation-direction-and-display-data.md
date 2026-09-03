# 0097. Declare relation direction and display data

- Status: Superseded in part by [[0130]] and [[0157]]; supersedes [[0005]]
  and changes [[0006]], [[0084]], and [[0093]] relation rules; amended by
  [[0119]]
- Date: 2026-08-04

## Context

A relation field combined resource facts with view links and future lookup settings. Linking, selection, and child creation are uses of a relation, not facts about the resource relationship.

## Decision

A relation field declares only direction and display:

```ts
fields.ref("category", () => categories, "name");
```

A `has` relation uses `of`. The far resource reference allows compile-time checks of `displayKey`. Relation declarations do not contain views, links, or lookups.

Uses enter through role variants. A link uses `displayVariant: linkTo(...)`. A picker uses
`inputVariant: lookupVia(...)`.

`linkTo` creates a nominal link target. It references a view and maps each declared view parameter to a record key. An omitted map entry uses a record key with the same name. Only a view with at least one parameter can be a link target.

Protocol link target data includes `kind: 'link'`, resource, view, and ordered argument keys.

The remapper limits a related record to `displayKey` and target argument keys. A missing required key rejects the complete related value. A scalar can pass through as display text when no link needs a record.

`lookupVia` was reserved here and initially threw `E_LOOKUP_NOT_DESIGNED`. [[0099]] completes it.

## Consequences

- Relation declarations contain resource facts only.
- `ref` and `has` remain structurally different.
- Link targets use declared view parameters instead of `needsRow`.
- An unlinked relation can use a scalar display value.
- Each supported relation role has its own remapper and frontend primitive.
- Table row links remain open in this record.
