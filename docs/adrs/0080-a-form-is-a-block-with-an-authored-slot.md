# 0080. A form is a block with an authored slot

- Status: Accepted
- Date: 2026-07-30

## Context

[[0069]] superseded [[0027]] and said a form block "will be its sibling over the same fields",
leaving the form's own node shape unwritten. Reaching for it, the first question is what a form
*holds*.

"Fields" is the obvious answer and it does not survive a real screen. An order being built has a
basket whose total the server recomputes, a tax-ID lookup that displays a registered name, and a
shipping address whose region control the server decides the existence of. Those are a zone, a
read-only block and another zone — nodes, not fields. A form that holds only `Field[]` is terminal
like a table, and none of them fit inside it.

Two wrong turns were taken before this settled, and both are worth recording because they look
right.

The first made the form a **host**, a fourth tier member beside the zone: a boundary carrying a
submit scope the way a zone carries a refresh scope. The symmetry is real and the conclusion is
wrong. A host has identity, state and a callback, and is a refresh boundary ([[0055]]). A form has
none of those. It scopes submission, and submission is not a fetch.

The second kept the form as a fields-holding block and put the refreshing regions *outside* it,
reaching them with HTML's `form` attribute. That works in a browser and hides the submit boundary
from the node tree, which is the one thing the protocol exists to state.

The answer was already written. [[0055]] says: "A block author who wants to hold zones declares an
authored slot."

## Decision

**A form is a block with an authored slot.** It sits in `Blocks` beside `panel` and `section`, and
its content admits a boundary anywhere a block may stand ([[0061]]):

```ts
FormNode.slots.content: (Block | ZoneNode)[]
```

Nothing new is needed at the tier level. A form is a container in [[0055]]'s sense — which is not a
category a node is admitted to, but any block that declares an authored slot.

**The fields live in blocks of their own, and they are distinguished by submission shape.** This is
FormKit's `group`/`list`/`repeater` distinction, which sorts them by the value each produces rather
than by how each looks:

| block | submits |
| --- | --- |
| `form-fields` | each field at its own key |
| `form-group` | one nested object at the group's key |
| `form-repeater` | an array of objects at the key, addressed by index |

FormKit's `list` — an array of scalars — is refused. It exists only to save one level of nesting
over a single-field repeater, and a third structural kind is not worth that.

**`form.group` is not `fields.group`, and both are right.** [[0068]]'s group reads its children out
of a flat row at their own keys and assembles a nested object on the way out. A form group declares
that the *submission* is nested. Same shape, opposite direction, so they cannot be one builder.

**A read-only block inside a form is display and registers nothing.** A `datalist` in a form's slot
carries its own `data` ([[0072]]) and renders no inputs, so its keys cannot reach the payload however
they are named. This is what makes "show me the details" and "fill them into the form" one mechanism
with two answers: the same zone, the same trigger, a different block kind. A prototype confirmed a
lookup's four displayed values reach the screen and none of them reach the submission.

**The builder for a field-bearing block is its own call, not a chain.** `form.fields(...)` returns a
block that goes in the form's slot, the way `widgets.stat()` returns one that goes in a group's.

## Consequences

- **The form's slot is where a zone belongs**, which is the whole reason the slot exists. A basket
  that recomputes, a region control the server decides on, and a lookup that displays a record are
  all zones inside a form.
- **A form inside a zone is legal and a zone inside a form is legal; both at once is not.** The
  transitive case has to be refused at the SDK seam, the same place [[0061]] refuses direct nesting.
- **Every block that can sit in a form carries a reveal condition**, so the property is extracted
  rather than restated on each. Five kinds wanted it before that was worth doing, and the rising
  count is the observation: revealability is a property of being inside a form, not of any block.
- **Grouping fields for layout and grouping them for submission are different things** and now have
  different homes. `fields.group()` still says "these five columns are one property" everywhere
  ([[0068]]); `form.group()` says "these submit nested".
- **A field-bearing block is what a zone produces**, so an edit form can put its record fetch inside
  a zone and pay it only when that zone refreshes, rather than on every partial ([[0056]]).

## What this does not settle

**Whether a single conditional field deserves a shorthand.** Revealing one field means putting it in
its own `form.fields()` call, since the condition is carried by the block. Keying it by field name on
the block — `.reveal('vatNumber', { hasVat: true })` — is the established idiom for
per-field settings ([[0072]], [[0073]]) and was not chosen, because a separate block makes the
conditional set explicit. The cost is that a revealed field cannot share a row with an always-visible
one.

**Multi-step forms.** A wizard needs step state, which is state that changes what is fetched, which
makes it a zone concern rather than a form one ([[0059]]). FormKit ships it as a plugin, and the same
shape — an extension ([[0074]]) — is the likely answer here. Nothing about this record is spent
either way.
