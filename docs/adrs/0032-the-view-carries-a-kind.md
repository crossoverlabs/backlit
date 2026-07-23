# 0032. The view carries a `kind` like every other node

- Status: Accepted
- Date: 2026-07-22

## Context

Nodes are discriminated by `kind` ([[0007]]), and a renderer switches on that discriminant as
it walks a payload. The view was the exception. It was a bare envelope — an id and its slots
([[0009]]) — with no tag, so the one shape at the top of every tree had to be recognised by its
structure rather than by a discriminant, while everything beneath it was recognised by tag.

## Decision

The view carries a `kind`, the same as the nodes it holds. It remains the root of the tree and
the only host that contains other hosts ([[0026]]), but on the wire it is tagged like everything
else. A consumer identifies a view by its discriminant, never by the shape of its fields.

## Consequences

- Dispatch on `kind` is uniform from the root down; there is no untagged special case at the top.
- The discriminant is added now, while nothing parses view payloads, rather than as a breaking
  wire change once consumers exist ([[0007]]).
- The view staying the scope-owning root ([[0026]]) is untouched; being tagged is a wire concern,
  not a change to what a view is.
