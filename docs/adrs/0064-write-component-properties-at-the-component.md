# 0064. Write component properties at the component

- Status: Accepted; zone refresh parameters changed by the amendment (2026-07-28)
- Date: 2026-07-28

## Context

Many named component property types only repeated a one-line object type in another file. `ZoneIdentity` also used `Pick` to create a second name for part of `ZoneNode`, although callers already had a node.

## Decision

Write component parameter types inline:

```ts
function ZoneBlock({ node }: { node: ZoneNode });
```

Do not create a named type only for one component parameter.

Use a protocol type directly. Do not create `Pick` or `Omit` aliases only to document which properties a function reads.

Keep renderer types that name real concepts, such as registries, context values, client contracts, `FieldPrimitiveComponent`, `BlockComponent`, and `BlockNode`.

## Consequences

- A component signature shows its full input in one place.
- `types.ts` contains only types that need names.
- Protocol node types remain the single names for node structures.
- Public argument types with useful names, such as `BacklitClientConfig`, can remain.

## Amendment (2026-07-28)

A refresh control can exist outside its target zone and cannot hold a `ZoneNode`. Therefore, `zoneKey` and `useZoneRefresh` take `resource`, `view`, and `id` as separate parameters.

This keeps the main rule. The code does not add a `Pick` type or a new alias for the three values.
