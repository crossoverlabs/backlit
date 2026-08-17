# 0129. Hoist target addresses and carry the rest per row

- Status: Accepted; the wire shape for [[0128]] entries
- Date: 2026-08-17

## Context

Row targets need per-record values — args at least, often presentation —
and the wire must not repeat what every row shares.

Three earlier shapes were rejected:

- **A per-row authoring callback.** The table calls a callback with each
  row and collects the entries it returns. Inside that callback every
  member is a plain value, so nothing can be told apart for hoisting,
  and a callback is free to do anything — compute entries, skip them,
  reorder them — which no analysis can see through.
- **Positional identity.** One declared list, rows aligned by index with
  `null` holes. It breaks on the natural conditional
  `condition ? entryFoo : entryBar`, because one position then carries
  two different entries.
- **Hoisting a full static half.** Deduplicate entries by address, text,
  and icon together. Two placements naming one view with different text
  then multiply the registry, and a shared member is ambiguous when the
  copies disagree.

## Decision

Row targets are declared once, as values — `onRowClick(target)`,
`setRowActions([target, ...])` — and each target's members are authored
as one value for all records or as a function read per record
([[0127]]). Skipping a target for one record is the args function
returning undefined; a dedicated skip member on the target may follow.

The wire splits every target on its stable identifiers ([[0128]]):

- The node's `targets` registry holds one member per distinct identity —
  `kind`, `resource`, `view` or `action` — in first-occurrence order,
  and nothing else. Two placements naming the same view share one
  member, each carrying its own members with its data.
- Each record carries the per-record halves that resolved for it:
  `$click` for the row click, `$actions` in declared order with declined
  targets absent, not null. Every value rides a `target` index into the
  registry, stamped by the block that hoisted the node. Args, text,
  icon, tooltip, destructive all travel here — a member authored as a
  value holds for all records but still travels per record, since the
  registry carries identity and nothing else.

Deduplication is a string of the identifiers per declared target — a
handful per table, never per row.

Keys with the `$` prefix inside row objects belong to the renderer. Row
data may use `$` in its own keys; only the reserved names are taken, and
[[0008]]'s separation extends to them.

Targets on fields are not in the registry. A field's link completes on
the field itself ([[0130]]): the address on the field node, the
per-record members beside the field's value. The registry serves the
row-level positions only — collecting targets from arbitrarily nested
fields would put walking knowledge into every block.

## Consequences

- Conditional targets cost nothing on the wire: the condition runs on
  the server, the wire carries the outcome ([[0133]]).
- Constant text and icon repeat on every row. This is bytes, not
  structure, and compresses well.
- The client resolves an index and reads values. It never reads a record
  key; `argsKeys` and its client half are gone ([[0127]]).
- The row click shares the registry with the actions, so a click and an
  action naming one view share one member.
- A declared target is hoisted even when every record declines it: the
  registry states what was declared, the rows state what resolved. The
  registry is deterministic from the declaration alone.
