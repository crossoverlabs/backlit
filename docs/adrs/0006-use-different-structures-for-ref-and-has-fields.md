# 0006. Use different structures for ref and has fields

- Status: Accepted; ADR 0097 updates the input structure
- Date: 2026-07-17

## Context

A ref points from the current record to related records and can use a picker. A has field
shows records that point to the current record and does not use a picker by default.

## Decision

Ref fields include picker configuration. Has fields do not include picker configuration.
Their input role can only use the link variant. The type structure enforces this
difference.

## Consequences

- Picker configuration on a has field does not compile.
- The protocol does not include unused picker data.
- A future attach-existing feature needs a new decision.
