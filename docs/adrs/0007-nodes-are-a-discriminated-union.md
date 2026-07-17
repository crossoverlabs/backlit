# 0007. Nodes are discriminated by `kind`, like fields

- Status: Accepted
- Date: 2026-07-17

## Context

A view holds nodes in its slots, and a renderer has to switch on what each one is. Fields
already solved this with `kind`; nodes were typed without it.

While `TableNode` is the only node kind, no union exists and the discriminant looks like
dead weight.

## Decision

Every node carries a `kind`. `TableNode` is `kind: 'table'`. The union arrives when a
second node kind does.

## Consequences

- Adding the discriminant now is free. Retrofitting one after the SDK is emitting payloads
  is a breaking wire change for every consumer that already parses them.
- New node kinds are additive.
