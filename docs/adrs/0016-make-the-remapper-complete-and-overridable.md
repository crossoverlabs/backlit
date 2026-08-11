# 0016. Make the remapper complete and overridable

- Status: Accepted
- Date: 2026-07-17

## Context

Every built-in field kind needs a remapper. Hosts also need overrides for data-source
formats such as epoch seconds or `'Y'` booleans.

## Decision

Use a plain object with one remapper for each `Field['kind']`. Type it with a mapped
type. Do not use class inheritance.

Accept overrides as `Partial<Remapper>` and merge them over the defaults. A remapper
receives all present values, including `null` and `undefined`. The caller handles a
missing key before it calls the remapper.

## Consequences

- A new built-in kind causes a compile error until it has a remapper.
- Overrides must handle empty values.
- Missing keys and present empty values remain different cases.
- A host-added kind without a registered remapper causes a runtime error.
- `registerRemapper` sets a global default for a built-in or host-added kind.
