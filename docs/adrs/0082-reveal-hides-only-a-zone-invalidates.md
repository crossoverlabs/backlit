# 0082. Reveal hides; only a zone invalidates

- Status: Accepted
- Date: 2026-07-30

## Context

Two things look like the same feature and are not.

A shipping address revealed by a "ship the package" toggle is already in the payload. Nothing needs
fetching; the only question is whether it is drawn. A state control that appears when a country is
chosen is not in the payload at all, and which countries have states is a database.

Written as one mechanism, the cheap case pays for the expensive one — a checkbox costs a network round
trip. Written as two, the question becomes where the line is and what the cheap one is allowed to say.

The client-side half is where every schema-driven form library ends up shipping an expression
language. JSON Forms takes a whole JSON Schema as a rule condition. FormKit's is a template language
with the full operator set, string concatenation and callable functions injected through a `data`
prop — and FormKit needs it, because it is client-only and has no producer to ask. Formily's
`x-reactions` is the same bet. RJSF's documented failure is downstream of it: switching a `oneOf`
branch reshapes the form tree, remounts inputs and drops what the user typed.

Backlit has a producer. So the client-side condition can be small, and everything that is not small
is a zone.

## Decision

**The condition is data, not a function.** A closure cannot be serialized to a mobile renderer or an
MCP viewer, and the producer runs before the draft it would read exists. Whatever a reveal condition
is, it crosses the wire.

**One primitive: a record of field path to expected value, which is an AND. There is no OR.**

```ts
.revealWhen('shipPackage')                            // truthy
.revealWhen({ method: 'express' })                    // equals
.revealWhen({ country: ['US', 'CA'] })                // one of
.revealWhen({ shipPackage: true, country: ['US'] })   // AND
.revealUnless({ sameAsBilling: true })                // negated
```

AND falls out of the record for free. OR is inexpressible, and that is the line: needing OR is the
signal that the condition belongs in a zone, where the producer can run anything. The same vocabulary
serves an enable/disable effect — JSON Forms' four effects minus the two below.

**There is no `requireWhen`.** Conditional requiredness is the action's schema ([[0083]]). Putting it
here would validate in two places, which is the reason actions are separate at all.

**Reveal hides and never touches values.** A hidden field keeps what was typed, comes back when the
condition turns true again, and is submitted either way. What a filled shipping address means alongside
`shipPackage: false` is the action's business, not the form's.

**A zone clears what it produced, because that value is wrong rather than hidden.** When the country
changes, the old state is not a good value being kept out of sight — it is not a state of this country.
This is the whole distinction between the two mechanisms, and getting it backwards was the longest
wrong turn in the design: applying reveal's rule to a zone leaves a stale value the user can neither
see nor fix, and applying a zone's rule to reveal destroys an address because a toggle was flipped
twice.

**A reveal condition is not access control.** The revealed fields are in the payload whether drawn or
not. Microsoft and Quickbase both state this flatly of their own products, and it applies here
unchanged: `revealWhen` reduces noise. A field that must not leave the server is hidden by the producer
not emitting it, which is a different question with a different answer.

**A condition is authored where it applies, and repetition is what the source says.** Three blocks
carrying the same condition evaluate it three times, because that is three declarations. A set that is
one logical unit is a `form.group` with one condition on it. No node was added to hoist a condition out
of the blocks it governs.

## Consequences

- **Nothing is dropped from a submission**, so an omitted field never has to be told apart from a
  cleared one. That ambiguity is real on an edit form and it simply does not arise: the payload always
  carries everything the client holds.
- **The client evaluates against typed values**, which is not free. Read straight off an uncontrolled
  input, a checkbox is the string `"on"` and `{ shipPackage: true }` silently never matches — measured,
  in a prototype, as a region that stayed hidden while the box was ticked. Where that coercion runs is
  open at [[0081]].
- **A hidden region does not fetch.** A zone inside a hidden block is not asked, so revealing a region
  is what starts its requests.
- **Every block that can sit in a form carries the condition**, which is why it is extracted rather
  than restated ([[0080]]).
- **The vocabulary is small enough to read off a payload.** A path, an expected value, and a negation
  flag; no operators, no expressions, no functions in a `data` bag.

## What this does not settle

**How a condition inside a repeater row escapes to the form.** A row's condition is relative to the
row — `giftNote` reads that row's `isGift` — which is right, and it leaves no way to say "this row's
field, when the *form's* `isGift` is set". Some syntax for it will be wanted and none is chosen; every
candidate is a sigil nobody enjoys.

**Whether `visibleWhen` keeps its name.** `shaping.md` uses it for a server-evaluated,
request-scoped predicate that omits a field from the payload entirely. That is a different thing at a
different time against different state, and the two must not share a word. Neither is built; which one
keeps the name is unargued.
