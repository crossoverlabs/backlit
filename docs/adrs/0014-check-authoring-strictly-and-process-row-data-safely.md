# 0014. Check authoring strictly and process row data safely

- Status: Accepted
- Date: 2026-07-17

## Context

Code declarations can be checked at compile time. Database rows and API responses are
runtime data. A type declaration cannot guarantee that external data is correct.

Admin tools must also display damaged data so an operator can inspect it.

## Decision

Use strict compile-time checks for resources, fields, views, and `pick`. Treat row data as
`Record<string, unknown>`. Validate and remap it at runtime.

Do not throw because one field value is invalid. Report the defect and continue without
that value.

## Consequences

- `withData` does not compare row types with declared fields.
- Remappers must not silently create plausible but incorrect values.
- ADRs 0015–0017 define remapping and defect reporting.
- Hosts can add stronger row assertions for their own data adapters.
