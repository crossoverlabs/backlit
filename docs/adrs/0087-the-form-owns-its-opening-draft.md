# 0087. The form owns its opening draft; fields carry no defaults

- Status: Accepted
- Date: 2026-08-03

## Context

A form opens with values — a record being edited, a status that starts `active` — and the
question was where they are declared. The obvious answer is a `default` on each field, and
it does not survive the edit form: an edit form opens with the record's *current* values,
fetched by the view resolver at request time, which no static field declaration can hold.
So a form-level channel for the opening draft has to exist regardless, and once it does,
per-field defaults are a second mechanism covering only the weaker half.

Two more things rule the per-field shape out. A field is a shared primitive ([[0012]],
`shaping.md`'s criteria): a table and a datalist render the same `status` field and a
default value means nothing to them, while the same field wants different defaults per
form — "create order" starts `draft`, "duplicate order" starts with the source's status.
And once `form-group` and repeaters land ([[0080]]), the opening draft holds shapes no
single field can express — `lines: [{ product: '', quantity: 1 }]`, one seeded row.

Deriving defaults from the validation schema is closed off separately: authors may write
`z.default()`, but Standard Schema exposes no runtime introspection ([[0083]]), so nothing
can read it back out.

## Decision

**`useInitial()` on the form is the one channel for the opening draft.** An edit form
seeds the record, a create form seeds its defaults or nothing, and `FormNode.initial`
carries the result. There is no per-field default and none is planned.

**Keys are checked, values are not.** `FormInitial<Input>` maps the action's input keys
over `unknown`: a typo'd key is a compile error, while the values arrive raw from whatever
adapter fetched them and coerce to each field's wire shape at emit ([[0084]]). Typing the
values as `Partial<Input>` was considered and refused — it would reject the raw `Date` the
remapper exists to convert, forcing every author to hand-convert before the seam built to
do it.

**The fields a draft coerces against are the fields that reached the tree.** `form.fields()`
hands each block it mints a callback; the block reports its emitted field nodes at the
moment it emits them, and the form folds that slice of the draft through `remapFormInput`
right there. Nothing is walked and nothing is held: a block minted but never placed reports
nothing and coerces nothing, and a future API that drops fields can never leave a stale
ledger behind, because there is no ledger. The accumulator is armed per resolve and a
report outside one is a no-op, so a stray emission coerces into nothing.

## Consequences

- One mechanism serves create and edit; the difference is where the values came from, not
  how they travel.
- A key in `initial` with no field on screen passes through untouched — payload, not
  display ([[0084]]) — which is how a server-injected default submits without rendering.
- The emit-time callback couples coercion to emission on purpose: the same call that
  type-checks a block's names ([[0083]]) is the one that wires its coercion, so the two
  can never disagree.
- A builder serves one resolve at a time. That was already the system's contract — every
  builder is created inside a per-request resolver and a table holds its fetched rows —
  but the armed accumulator makes this builder the first place the contract is
  load-bearing, so it is now written down.
