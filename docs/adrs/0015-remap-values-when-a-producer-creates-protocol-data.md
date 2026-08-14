# 0015. Remap values when a producer creates protocol data

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-17

## Context

Data sources can return numbers as strings, booleans as numbers, and dates as `Date`
objects. Protocol data needs one stable representation.

## Decision

The producer remaps field values when it creates protocol data. The selected field role
defines the required value representation. The SDK is the first implementation.

All nodes that contain field data use the shared remapping service from ADR 0019.

## Consequences

- JSON clients receive usable values without renderer changes.
- All renderers receive the representation for the selected role.
- Renderers must not apply a second remap operation.
- Nodes carry per-field role selections so the frontend can select the matching
  primitive.
- Date, relation, and large-number representations require explicit contract rules.
