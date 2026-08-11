# 0011. Include the field name in the builder type

- Status: Accepted
- Date: 2026-07-17

## Context

`resource.pick('id', 'email')` must reject an unknown field name at compile time. The
field name must be part of the builder type for this check to work.

## Decision

Each field builder has a `Name` type parameter and exposes it through `FIELD_NAME`.
`fields.text('email')` returns `TextFieldBuilder<'email'>`. A resource accepts an array of
field builders and reads each name from the builder.

## Consequences

- `pick` checks names and preserves the exact returned builder tuple.
- The author writes each field name once.
- Standalone fields and resource fields use the same builder type.
- ADR 0012 can implement type-safe resource selection.
