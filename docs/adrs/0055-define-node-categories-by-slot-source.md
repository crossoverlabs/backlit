# 0055. Define node categories by slot source

- Status: Accepted
- Date: 2026-07-27

## Context

The earlier term `layout block` did not define a testable category. The protocol needs a structural rule for nodes that can contain other nodes.

## Decision

Use slot source to define node categories:

| Category     | Slots    | Content source | Traversal       |
| ------------ | -------- | -------------- | --------------- |
| Block        | None     | Its own data   | Stop            |
| Container    | Authored | Composition    | Descend         |
| View or zone | Produced | Callback       | Produce or skip |

A block has data but no node slot. A container has slots that the author fills during composition. A view or zone has content that its callback produces. Only views and zones own identity, state, and refresh scope.

Primitives remain leaf values. Each slot still defines the node types that it accepts ([[0009]]).

## Consequences

- The `layout block` category is withdrawn.
- The view is the root zone. Both use the same produced-content category.
- Zone placement follows from authored slots ([[0056]]).
- Traversal enters authored slots and stops at produced slots.
