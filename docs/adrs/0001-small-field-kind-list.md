# 0001. Keep the field kind list small and express variants as formats

- Status: Accepted
- Date: 2026-07-17

## Context

Every `kind` in the `Field` union is a branch some renderer has to implement, in every
renderer that exists — web, mobile, MCP. A `format` is usually just a formatting function.

The first fields typed by hand folded `email`, `url` and `phone` into `TextField` as a
`format` rather than promoting each to its own kind. That set the precedent.

## Decision

Field kinds stay few. The starting set is `text`, `number`, `boolean`, `date`, `enum`,
plus the two relationship kinds (see [0006](0006-ref-and-has-differ-structurally.md)).

A new kind is justified when a value has a genuinely different *shape*. A new `format` is
the answer when it has a different *look*. Deliberately not aiming for full coverage.

## Consequences

- The number of renderer branches stays bounded, and adding a format is cheap.
- `Field` is a discriminated union, so new kinds land without breaking existing consumers.
- Images, JSON, files, rich text and arrays of free text are all deferred until something
  real needs them.
- `format` is optional everywhere, so every kind has a plain default rendering.
- The union is no longer closed. `Field` is now an augmentable registry ([[0018]]), so a
  host may add a kind. This rule governs the *built-in* set — keep it small and reach for a
  `format` first — but it does not close the union to hosts.
