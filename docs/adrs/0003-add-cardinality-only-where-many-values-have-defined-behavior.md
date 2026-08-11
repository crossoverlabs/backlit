# 0003. Add cardinality only where many values have defined behavior

- Status: Accepted
- Date: 2026-07-17

## Context

The first design proposed `cardinality: 'one' | 'many'` for all fields. Many values do
not have defined display and input behavior for every field kind.

## Decision

Add `cardinality` only to enum, ref, and has fields. These kinds have defined behavior for
one or many values. The property is optional.

Do not add a property only to make all field kinds consistent.

## Consequences

- Repeated free-form text is not supported.
- A later ADR can add it after its display and input behavior is defined.
- Field kinds can have different properties when their behavior is different.
