# 0086. A group submits the way it displays: one object at its key

- Status: Accepted; resolves an ambiguity between [[0068]] and [[0080]]
- Date: 2026-08-03

## Context

[[0068]]'s group was defined for display: the record arrives flat, the children read from
it at their own keys, and what travels is an object assembled under the group's key. Read
flat, travel nested — a one-directional rule, written when every consumer of a wire value
was a display.

A form is the first place data flows back, so for the first time both directions are live
and the rule contradicts itself. Pick `fields.group('address', …)` into a form and the
renderer naturally registers its inputs at `address.line1` — nested, because nested is what
travels — while the record the group came from is flat, so a handler writing those columns
wants `{ line1, city }` at the top level. Whichever shape submission takes, someone is
surprised.

There is also a gate problem. [[0083]] checks field names against the action's input, and
a group builder carries only its own name in its type — its children are `Nodeable<Field>[]`,
runtime values. If submission is nested, whether the schema's `address` object has the keys
the group's children use is exactly what the gate cannot verify.

The tempting fix was to refuse groups in forms until `form-group` (the block [[0080]]
defines for declared-nested submission) landed and forced the question. That punts a
decision the first real form would hit anyway.

## Decision

**A group's value is an object at its key, everywhere — display and submission alike.**
Picking a group into a form is opting into `address: { line1, city }` in the payload, and
the action's schema must expect an object there. This is documented behaviour, not a
checked one: an author who wants the columns flat declares them as fields of their own and
does not reach for a group.

**The name gate stops at the group's key, deliberately.** `'address'` is verified against
the schema's input; what is inside the object is the group's own business, past where
checking reaches. A mismatch inside surfaces at submit, not at compile — the same
asymmetry [[0083]] already accepts for conditionality, taken knowingly here.

**The coercion side is already recorded.** [[0084]]'s `remapFormInput` reads a group at its
own key because the draft mirrors the submission; this record is why the submission is
shaped that way.

## Consequences

- The rule is statable in one line — a group's key holds an object, wherever it appears —
  instead of one rule for reading and another for writing.
- `form-group` ([[0080]]) remains distinct and still earns its keep: it declares nesting at
  composition time over ad-hoc fields, including schema-only ones no resource vouches for.
  `fields.group` says a *record property* is an object; `form-group` says a *submission* is.
- A resource whose group mirrors a flat table cannot round-trip through a form without the
  handler unnesting — that cost lands on the action, which is where data-shape work belongs
  (`shaping.md`: Backlit holds no opinion on how data is shaped).
- When `form-group` lands, the blind-below-the-key limitation can be revisited for both
  blocks at once; nothing here forecloses a deeper gate if one becomes checkable.
