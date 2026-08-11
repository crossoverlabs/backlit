# 0007. Identify every node with `kind`

- Status: Accepted
- Date: 2026-07-17

## Context

A renderer must identify each node in a view slot. Fields already use `kind` for this
purpose.

## Decision

Every node has a `kind` property. The node union uses this property as its discriminator.

## Consequences

- A renderer can select a component by node kind.
- New node kinds are additive protocol changes.
