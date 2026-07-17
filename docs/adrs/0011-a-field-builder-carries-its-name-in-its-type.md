# 0011. A field builder carries its name in its type

- Status: Accepted
- Date: 2026-07-17

## Context

A resource holds a list of fields, and `resource.pick('id', 'email')` must reject a name
the resource does not define — at compile time, not just at runtime. That is only possible
if the field's name survives in its type. `fields.text('email')` returning a plain
`TextFieldBuilder` has forgotten `'email'` the moment it returns.

The fields could instead be a record keyed by name, which puts the names in the type for
free. But a standalone field still needs its own name (`shaping.md` uses `field.number`
outside any resource), so the name would be written twice — once as the key, once in the
builder — and the two could silently disagree.

## Decision

Each field builder takes a `<Name extends string>` parameter and exposes it through the
`FIELD_NAME` symbol: `fields.text('email')` is a `TextFieldBuilder<'email'>`. The resource
takes fields as an array, not a record, and reads each name off the builder.

## Consequences

- `pick` is type-safe against a typo, and infers the exact tuple of builders it returns.
- The name is written once, at the builder, and cannot drift from a separate key.
- The name is part of a field's identity in the type, the same way `kind` is — the type is
  now as truthful as the runtime, where it was under-typed before.
- `FieldsFactory` methods are generic, so the name literal flows into the SDK's public
  `.d.ts`. The `= string` default keeps a bare `TextFieldBuilder` annotation compiling.
- Enables [[0012]]: without the name in the type there is no type-safe `pick`.
