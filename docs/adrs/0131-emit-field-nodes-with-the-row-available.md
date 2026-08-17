# 0131. Emit field nodes with the row available

- Status: Accepted; the emit path for [[0127]] and [[0132]]
- Date: 2026-08-17

## Context

Authored configuration lives on the field builder, where the user typed
it. Some of it is per-record ([[0132]]) and cannot serialize, so it must
not reach the wire node. Something must produce the node once and the
values per record, from one authored instance.

Two factorings were rejected:

- **The remapper resolves configuration.** The remapper reads config off
  the wire node — the former `remapCurrency` read `currencyKey` from the
  node — so server configuration leaks into the protocol, and function
  values cannot ride there at all.
- **One emit method that takes the row.** A `TO_NODE(ctx, row)` that
  serves both halves runs once per record, and the block must then
  derive the shared node from one of the calls. Two questions, two
  methods.

## Decision

A builder answers each half through its own member, and the same
instance answers both:

- `TO_NODE(ctx)` builds the node once: the static configuration and
  nothing per-record.
- `VALUE_FOR(record, node, report, options?)` builds the value for one
  record. The consumer hands back the node it built once, so nothing is
  rebuilt per record. Returning undefined means the builder declined the
  record. The member is optional on `Nodeable`: a builder whose node is
  complete on its own does not define it.

The value carries no registry index. The consumer that hoisted a target
node stamps the index on what came back — builders never know where a
node landed.

Inside `VALUE_FOR`, the field is one encapsulated unit ([[0130]]):

- It checks presence — "the field is missing from the record" is the
  field's own report, moved out of every remapper.
- It converts the raw value through the remapper registry. Remappers
  narrow to value conversion: a raw value in, a wire value for the kind
  out, a defect for garbage. They read no configuration and no record,
  and assemble no shapes. This amends [[0015]], [[0016]], and [[0019]]:
  one service, one map per role, units that convert only.
- It resolves its per-record configuration ([[0132]]) and assembles the
  value.

The blocks shrink to loop owners: hoist target nodes, call `VALUE_FOR`
per record with each field's node, stamp indexes, collect defects. A
field without `VALUE_FOR` falls back to the remapper registry directly.

A create form is the one context without a record; its fields receive an
empty record, and per-record configuration resolving undefined leaves
members absent, so the empty record needs no special path.

## Consequences

- Authoring configuration cannot cross the wire. The node type and the
  authoring option type are two types, and only the node type lives in
  the contract.
- Display and input remappers are symmetric: both convert values only.
- An extension field kind ships one builder — `TO_NODE`, optionally
  `VALUE_FOR` — one value remapper per role, and its contract types.
- One instance derives both halves, so the node and the values cannot
  disagree about the configuration they came from.
- The form initial-data path still walks nodes and cannot convert
  relations; it moves onto the field builders when forms are reworked.
