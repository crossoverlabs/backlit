# 0012. Keep resources in the SDK authoring API

- Status: Accepted
- Date: 2026-07-17

## Context

A resource defines fields once so other SDK APIs can reuse them. The protocol does not
need the complete resource object.

## Decision

`Resource` is a plain SDK class. It is not a node and has no `[TO_NODE]()` method. It
stores field builders, rejects duplicate names, and provides type-safe `pick(...names)`.

## Consequences

- Renderers receive nodes, not resources.
- The resource API removes repeated authoring data.
- `pick` returns the same builder instances. An author must clone a builder before a
  local mutation. This remains a known risk.
