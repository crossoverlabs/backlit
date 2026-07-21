# 0019. Coercion is a global producer primitive

- Status: Accepted
- Date: 2026-07-21

## Context

Coercion runs in the producer at emit ([[0015]]), and its first implementation lives inside
the table's `[TO_NODE]()`. That location is incidental. Coercion turns adapter values into
wire values per field kind, and every node that carries field-shaped data — boards, detail
views, forms, whatever follows the table — needs exactly the same step against the same
field vocabulary.

Treating coercion as a table detail — its per-kind dispatch, its defect reporting, its
guard for an unregistered kind — scopes a system-wide primitive to the first thing that
happened to need it. Fields are global; their coercion is too.

## Decision

Coercion is a global primitive, not a node's concern. The remapper registry, the per-kind
dispatch, the defect side-channel ([[0017]]), the guard for a missing coercion, and global
registration together form one shared coercion service that every node emitter delegates
to. The table is its first consumer, never its owner.

Coercion has two registration axes. `registerRemapper(kind, coerce)` sets the global
default for a kind — built-in or host-added — because an adapter quirk (epoch seconds,
`'Y'` for true) belongs to the data source, not one node. `useRemapper` overrides per emit,
layered on top ([[0016]]).

Because a host can widen `Field` ([[0018]]) with a kind the SDK never compiled against,
exhaustiveness cannot be enforced only at compile time. A kind reaching coercion with no
registered method throws with full context — kind, key, row — rather than emit a silently
wrong value.

## Consequences

- Every future node emitter runs the same coercion, so a field value means the same thing
  on the wire regardless of which node carried it ([[0015]]).
- Coercion lives in `fields_remapper.ts`: the default set (`fieldsRemappers`), registration
  (`registerRemapper`) and application (`coerceField`) in one file. `coerceField(field,
  value, onDefect)` is the whole primitive — it takes a column and a value and returns the
  coerced value, owning only the remapper dispatch, the missing-coercion guard and the call.
- The primitive assumes nothing about the surrounding shape. Whether the value came from a
  key-value row, and where the result goes, is the caller's call: the table keeps its own
  concerns — iterating rows, the missing-key check ([[0017]]), and assembling the record —
  and calls `coerceField` per value.
- The runtime guard is the exhaustiveness backstop across the augmentation boundary; the
  compile-time break ([[0016]]) still covers built-in kinds.
- This mirrors the renderer side: coercion is the global field primitive at emit, rendering
  is the global field primitive at display ([[0020]]).
