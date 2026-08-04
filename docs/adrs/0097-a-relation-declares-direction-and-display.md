# 0097. A relation declares direction and display, and its uses ride the hints

- Status: Accepted; supersedes [[0005]]'s inline target, amends [[0006]], [[0084]] and
  [[0093]]'s relation thesis
- Date: 2026-08-04

## Context

A relation field carried its whole life inline: the view it linked to, the key that
displayed it, the identifier that addressed it, and two reserved selection keys for a
picker nobody had built. The vocabulary settlement pulled at the bundle and it came
apart — linking is one *use* of a relationship, selection is another, creating a child
under a parent is a third, and none of them is a fact about the resource. What is a
fact about the resource is the thing an adapter hands back: `product.category` arrives
as an object, and nobody should reshape their query results to display one.

## Decision

**A relation field declares direction and display, and that is all.** `fields.ref('category',
{ to: () => categories, displayKey: 'name' })` — where it points, given as a thunk so
`displayKey` compiles against the far resource's own field names, and which key on the
related record holds the text to show. A has reads the same way with `of`. Nothing
about views, links or lookups lives in the declaration.

**Every use of the relationship rides the hint channels.** The hint rule generalises:
each kind declares what its hints accept, and a relation's accept targets. A ref shown
as a link is `displayHint: linkTo(() => categoryDetail)`; a has in a form shows as
links or text through the same channels; a ref edited through a picker is
`inputHint: lookupVia(...)` the day lookups exist. Hints are field properties, so the
default is declared once and a view adjusts a clone — no per-view restating, no
resource-level view reference.

**`linkTo` and `lookupVia` are global vocabulary minting nominal targets.** A link
target captures the view (thunk-tolerant for import cycles) and an optional map from
its declared params to record keys — a param not named reads a key of its own name.
The classes' private fields make them nominal, so the factory's compile-time check
against the view's param tuple cannot be walked around, and only a view that declares
at least one param can be targeted. The wire target carries `kind: 'link'`, the
resource, the view and the keys to read, in declared order; the link's text is the
field's own `displayKey`.

**The remapper trims a related record to the declared keys.** What travels off a
related record is exactly what the field and its targets read — `displayKey` plus each
target's param keys — so nothing undeclared leaks and nothing unread weighs a row
down. A record missing a needed key is refused whole, one bad member refuses a set,
and a scalar passes through as ready display text unless a link needs the record —
[[0084]]'s refusal, retold over declared keys.

**The lookup is a fourth request shape, deferred.** Fetching candidates for an input
is neither a view, a partial nor an action, and it is not only for relations — any
input could look up. `lookupVia` exists so the vocabulary is reserved, and it throws
`E_LOOKUP_NOT_DESIGNED` so authoring it cannot silently do nothing. Creating a child
under a parent needs no vocabulary at all: it is a form targeting the child's action
with the parent in the address tail ([[0094]]).

## Consequences

- [[0005]]'s inline target is superseded: a relation's target moved from the
  declaration to the hints, and the selection keys died with the lookup deferral.
- [[0006]] stands — ref and has still differ structurally — with the difference now
  including their input shapes: a set of records is never one control, so a has's
  input hint is a link or nothing.
- [[0093]]'s relation thesis (`linkTo` in the field's target, `linkIdentifier`, the
  `needsRow` gate) is replaced by targets on hints and the param-tuple check, which is
  stronger: a missing param is a compile error rather than a wrong-shaped view.
- An unlinked relation costs nothing: the author may project display text in the
  query and the remapper passes the scalar through.
- The renderer draws every relation through one component reading the field's hints;
  making a has reachable stopped being a code change anywhere.

## What this does not settle

**The lookup itself** — its request shape, its wire vocabulary, and what
`selectionKey`-like declarations return as. Reserved, priced, unbuilt.

**Reaching a row from a table.** Still open from [[0093]], and now one small step:
`linkTo` on a non-relation field, reading params off the row's own record, is the same
grammar with no new concepts — undesigned only because no consumer has asked yet.
