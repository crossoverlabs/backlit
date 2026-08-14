# 0062. Name only useful type concepts

- Status: Accepted
- Date: 2026-07-28

## Context

Several type aliases only shortened unions of other aliases. A reader had to open multiple files to learn which values a function accepted. Some names also described the types incorrectly.

## Decision

Create a type alias only when its name identifies a useful concept. Inline an alias that only shortens a union.

Use these tests:

- A reader should need at most two references to reach a concrete type structure.
- Removing the alias must remove useful meaning. If it does not, inline the type.

Common helpers such as `OneOrMore`, `AsyncOrSync`, and `LazyImport` remain useful because their names have stable meanings.

Remove `Producible`. Rename `Composable` to `Producer` and define it directly as `Nodeable | Resolveable | ZoneBuilder`. Rename `resolveProduced` to `resolveZoneContent`.

## Consequences

- `Producer<Widget>[]` has one direct definition.
- Zone content resolver signatures show that they exclude `ZoneBuilder`.
- New one-use unions stay at their use sites.
- Useful types such as `Producer`, `FieldRemapper`, `RequestContext`, and `ResourceLoader` remain named.
