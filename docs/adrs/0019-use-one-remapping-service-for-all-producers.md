# 0019. Use one remapping service for all producers

- Status: Accepted
- Date: 2026-07-21

## Context

The first remapping code was inside the table builder. Every node that contains field
data needs the same remapping behavior.

## Decision

Use one shared service for remapper registration, dispatch, missing-remapper checks, and
defect reporting.

`remappers.registerRole` registers the complete remapper map for a field role.
`remappers.registerRemappers` changes selected field-kind remappers for a registered
role.

Blocks do not accept local remapper overrides. A block selects the role for each field.
The role and field kind select the remapper. Add a new role when one block needs a
different representation.

If no remapper exists for a kind, throw an error that identifies the kind, field, and
data location.

## Consequences

- A field value has the same protocol representation in every node.
- Producers keep responsibility for record iteration and output assembly.
- Runtime checks support field kinds that the SDK did not compile with.
- `field_remappers/main.ts` contains the registry and orchestration.
- Each built-in role and field kind has one self-contained remapper file.
