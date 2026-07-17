# 0012. The resource is an authoring-only class, not a node

- Status: Accepted
- Date: 2026-07-17

## Context

`shaping.md` calls the resource the backbone of the authoring layer: fields are defined
once on it, and every other API references them. The protocol itself has no resources —
it expresses tables, views and detail views, and identifiers point across resources.

## Decision

`Resource` is a plain class. It is not a `Nodeable` and has no `[TO_NODE]()`: it never
crosses the wire. It holds the fields, rejects a duplicate name at construction, and
exposes `pick(...names)` returning the named field builders in order, type-safe per
[[0011]].

## Consequences

- The resource stays entirely in authoring. What reaches a renderer is the nodes its
  fields produce, never the resource.
- Repetition that the flat protocol leaves explicit — a ref restating a target on every
  use — is the resource's job to remove, as `shaping.md` intends.
- `pick` returns the resource's own builder instances, so a caller that mutates one mutates
  it for every view. `clone()` on a field builder is the escape hatch: detach before
  reconfiguring. Nothing enforces this yet, so it stays a known sharp edge.
