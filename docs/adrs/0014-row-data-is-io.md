# 0014. Row data is I/O: strict authoring, lenient rendering

- Status: Accepted
- Date: 2026-07-17

## Context

A table declares columns and is handed rows. The question: should a mismatch between them —
a column with no matching key, a value of the wrong shape — be a compile error, or should
the panel render best-effort and report the problem?

Three facts decide it. The data is not part of the program: it lives in a database shared
with other services and hand-run migrations, so a type check validates the code against a
*claim* about the data, never the data. Backlit targets forty adapters, from SQL schemas to
schemaless stores, so any guarantee the weakest adapter cannot make is not a guarantee. And
an admin panel is the tool people reach for *because* the data is already broken — refusing
to render removes it at the moment it is needed.

## Decision

Draw the line at declaration versus boundary. What the program *declares* — resources,
fields, `pick`, views — is code checking code: be ruthless, and a bad `pick` must not
compile. What *crosses into* the program — the rows — is I/O: validate it, do not type it.

Rendering never throws on data. A defective cell renders as a visible affordance, never a
crash. Strictness moves to authoring time, where a developer is present to act.

## Consequences

- Rows are `Record<string, unknown>`; `withData` is not type-checked against the columns.
- The strict authoring layer and the lenient data layer are not in tension — they sit on
  opposite sides of the same boundary.
- "Lenient" needs a floor: a coercion that silently turns `''` into `0` or `'false'` into
  `true` is the dangerous outcome, worse than a blank cell. The floor is a per-kind coercion
  rule ([[0015]], [[0016]]) and a defect channel ([[0017]]), not JavaScript's defaults.
- Type-safe row assertions are not shipped, but a user who knows their adapter can write
  their own against the exported types. Deliberately their call, not the framework's.
