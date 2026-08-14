# 0120. Configure fields through immutable copies

- Status: Accepted
- Date: 2026-08-14

## Context

Resource fields are reused in tables, datalists, forms, lookups, and extension blocks.
One use can need a different label, description, role variant, or other option. Mutating
the shared builder would also change every later use.

Individual setter methods also repeat the field option vocabulary. They make each field
builder larger and require a new method for each new option.

Some values define the field itself. A different name, enum option list, relation target,
relation display key, or group member list is a different field.

## Decision

Each field builder constructor receives its fixed declaration values first and one
options object last. The constructor and `configure` accept the same options type.

`configure(options)` clones the field, merges the options into the clone, and returns the
clone. It never changes the original builder. Keep `clone()` as the explicit API for an
independent copy.

Do not add individual field setter methods. Do not let `configure` change the field name,
enum options, relation target, relation display key, or group members. Create a new field
when one of these values changes.

## Consequences

- A resource field is safe to reuse and configure for one block.
- Constructor and later configuration use one option vocabulary.
- A new field option does not require another builder method.
- Field identity and structural values stay stable after construction.
