# 0089. An option set is declared on the field and derived everywhere

- Status: Accepted; extends [[0083]]'s thesis to option vocabularies
- Date: 2026-08-03

## Context

An enum field declares its options on the resource; the action's schema constrains the
same value. Written independently, that is one vocabulary in two places — the form's
select offers what the field declares, the validator accepts what the schema lists, and a
new option added to one silently drifts from the other. This is [[0083]]'s field-name
problem one level down: there, names; here, the values a name may take.

The schema cannot be the source, for the reason [[0083]] records — Standard Schema exposes
no runtime introspection, so options for a select cannot be enumerated out of a validator.
The field can be: its options are plain data, declared where the field is.

The obstacle was the type. `z.enum` takes a tuple of string literals; a
`getOptionValues(): string[]` would satisfy no validator and the author would cast at
exactly the seam the derivation exists to make safe.

## Decision

**The enum builder carries its options in its type, and hands out values and labels as
tuples of literals.** `fields.enum()` captures the options with a `const` type parameter,
so `EnumFieldBuilder<'status', Options>` knows its options the way [[0011]] made every
builder know its name. `getOptionValues()` returns `readonly ['active', 'inactive']` —
which `z.enum` accepts directly, inferring the literal union — and `getOptionLabels()` is
its wording twin.

```ts
status: z.enum(customers.get('status').getOptionValues())
```

**`resource.get(name)` is how one field is reached for what it knows.** It is `pick` for a
single name without the array — same compile-time gate, same `E_UNKNOWN_FIELD` behind it —
returning the exact builder so what the field knows arrives typed.

**The derivation runs field → schema, and that direction is deliberate.** [[0083]] made
the schema the source of names and the form a checked reference; options flow the other
way because the field is where they are data. Neither direction generates a form and
neither restates: each side derives from wherever the fact is declared.

## Consequences

- One vocabulary: adding an option to the field widens the validator, the select and the
  badge display in the same edit.
- The values must be literal on both ends: an author who widens the options annotation
  (`EnumField['options']`) gets `string[]` back and the validator refuses it — the failure
  points at the widening, which is the right place.
- Emit copies the options (`[...options]`), so a node handed to a consumer can be mutated
  without reaching back into the builder — previously the internal array leaked.
- The same capture pattern is available to any future field whose declaration a schema
  wants to derive from — a range's bounds, a ref's target — without a new mechanism.
