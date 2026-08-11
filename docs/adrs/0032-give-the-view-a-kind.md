# 0032. Give the view a kind

- Status: Accepted
- Date: 2026-07-22

## Context

Each protocol node has a `kind` discriminant ([[0007]]). The view was the only exception. Consumers had to identify it from its properties.

## Decision

The view has a `kind` like all other nodes. It remains the tree root and root state scope. A consumer identifies it from `kind`, not from its other properties.

## Consequences

- Dispatch by `kind` works from the root through all descendants.
- The protocol does not have an untagged root exception.
- This change does not change view ownership or scope.
