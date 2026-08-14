# 0069. Project one record through declared fields

- Status: Accepted; supersedes [[0027]]; renamed and extended by [[0072]] (2026-07-29)
- Date: 2026-07-28

## Context

Display and input need different components. They can share field declarations but must not share one block with a read/write mode.

## Decision

Add a `properties` block that projects declared fields over one record:

```ts
export type PropertiesNode = {
  kind: "properties";
  meta: { fields: Field[] };
  data: Record<string, unknown>;
};
```

It uses the same field kinds, role remappers, defect reporting, primitive registry, and
`resource.pick()` as a table. Its fields use the display role unless the block selects
another role for a field ([[0119]]).

It is a block with no node slot. It cannot contain zones. Use another section or panel when a property needs a complete block.

Use keyed data, not a list of `{ label, value }` pairs. Keyed fields preserve enum badges, relation links, date rendering, and registry overrides.

The renderer selects the label-and-value layout. It shows a placeholder for `null` so an empty property remains visible.

The original name is `properties`. It has no separate read-only namespace.

## Consequences

- [[0027]] is superseded. A future form is a sibling block over the same fields.
- Field groups remain available through [[0068]].
- A record page can combine this block with tables, widget groups, and zones.
- Several property regions use several blocks.
- Defect paths use row index `0` for the single record.

## Open points

- Emphasis for a total row remains open until [[0073]].
- Actions beside a value wait for the action node.
- Inline repeated records need a different block.
- Multi-column page layout remains outside the protocol ([[0025]]).
