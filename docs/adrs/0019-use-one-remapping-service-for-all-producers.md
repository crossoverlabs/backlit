# 0019. Use one remapping service for all producers

- Status: Accepted
- Date: 2026-07-21

## Context

The first remapping code was inside the table builder. Every node that contains field
data needs the same remapping behavior.

## Decision

Use one shared service for remapper registration, dispatch, missing-remapper checks, and
defect reporting.

`registerRemapper` sets a global default for a field kind. `useRemapper` sets a local
override for one producer operation.

If no remapper exists for a kind, throw an error that identifies the kind, field, and
data location.

## Consequences

- A field value has the same protocol representation in every node.
- Producers keep responsibility for record iteration and output assembly.
- Runtime checks support field kinds that the SDK did not compile with.
- `fields_remapper.ts` contains the shared implementation.
