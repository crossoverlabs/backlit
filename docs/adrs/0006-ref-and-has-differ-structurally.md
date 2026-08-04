# 0006. `ref` and `has` differ structurally, not by a flag

- Status: Accepted; amended by [[0097]] — the structural difference now includes input shape
- Date: 2026-07-17

## Context

Two relationship directions:

- `ref` — what this record points at. belongsTo at `cardinality: 'one'`, manyToMany at
  `'many'`. On create it renders a picker: choose the org this user belongs to.
- `has` — the inverse. hasOne or hasMany: a user has 100 posts, 2 profiles. It displays
  like a ref, but on create there is no picker, because the posts do not exist yet.

"No picker for has" could have been a convention, a comment, or a boolean.

## Decision

`RefField`'s target carries the selection pair. `HasField`'s does not, and `HasField` has
no input hint. The absence of picker configuration *is* the type.

## Consequences

- Declaring a picker for a `has` does not typecheck. The rule is enforced rather than
  remembered.
- Two target shapes exist, and a shared one would have handed the distinction back — a
  has-many of posts would carry picker configuration for a picker that never renders.
- If a `has` ever needs an attach-existing picker, that is a `ref`, or an explicit new
  decision — not a quiet widening of `HasField`.
