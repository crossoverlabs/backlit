# 0003. Declare cardinality only where "many" is a real shape

- Status: Accepted
- Date: 2026-07-17

## Context

`cardinality: 'one' | 'many'` was proposed as a standard property across all fields, for
symmetry. Symmetry turned out to be the only argument for most of it.

There is no such thing as a many-number or a many-boolean column worth rendering.

Many-text is real — tags, aliases, several emails on a contact — but it multiplies the
renderer's promise rather than extending it: `format: 'email'` plus `many` has no settled
rendering, and neither does `inputHint: 'textarea'` plus `many`. Tags with any curation at
all are a closed vocabulary, which is an enum.

## Decision

`cardinality` lives only on `EnumField`, `RefField` and `HasField` — the kinds where
"many" has an obvious rendering. It is optional on all three.

The contract does not carry a property purely so that every kind has it.

## Consequences

- Repeated free-form text is not expressible today. It can be added non-breakingly later,
  as an optional property on a union member, once its rendering is decided.
- Field kinds are asymmetric on purpose. "Why does enum have cardinality and text not"
  has an answer: enum-many renders one obvious way, text-many does not.
