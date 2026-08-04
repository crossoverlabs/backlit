# 0094. A view declares its params, and an address is a triple

- Status: Accepted; supersedes [[0093]]'s row vocabulary, generalizes its address thesis
- Date: 2026-08-04

## Context

A vocabulary cleanup found three names in the codebase for one concept — "row view" in the
SDK, "record view" in the contract's own docblocks, "detail view" across seven ADRs — and
found "row" itself claimed three ways: a table's data rows, a form's layout rows, and the
resource-level `rowView`/`rowAction` pair, with [[0008]] reserving `rowActions` for a fourth,
unbuilt table affordance.

Underneath the naming sat a real question: is one id enough? The frameworks that faced it
split three ways. Django's admin never addresses a child record at all — children are inlines
composed into the parent's page. Nova keeps single-id paths and carries the parent as query
state (`?viaResource=courses&viaResourceId=2`). Filament flattened until community plugins
forced nesting into v4 core, with `/courses/X/lessons/Y` declared through a `$parentResource`
property. The demand is real, and even in Filament's nested URL there is one primary identity
— the rest of the path is scope.

Backlit wants slugs, parent ids, and shapes not yet imagined, without becoming the thing
[[0004]] refused: a router. The way out is for a view to say what it needs, and for the
protocol to stop at that.

The words this settles live in `docs/glossary.md`; this records the decision behind them.

## Decision

**A view declares its params, and there is one kind of view.** `view('detail', { params:
['id', 'slug'] }, resolver)` — a named, ordered declaration, reaching the resolver as
`ctx.params`, a record typed from the tuple. A view that declares none is complete on its
own. `rowView`, `rowAction`, `RowViewDefinition`, `RowActionDefinition`, their contexts, and
`needsRow` are all retired: a row view was only ever a view with `params: ['id']`. Actions
declare params the same way, because they are the same fact on either side of a submission —
[[0093]]'s symmetry, kept.

**An address is the triple `{ resource, view, params }`.** Everything needed to invoke a
view, and `{ resource, action, params }` for an action. The address is abstract: the protocol
stays routing-free ([[0004]]) and how a host writes an address into a URL remains its own
business ([[0023]]).

**The reference serialization is a fixed prefix and a positional tail.** `resource/view/…
params`, values in declared order, each an encoded segment, never interleaved with static
words. The shape buys one property worth more than pretty URLs: a client forwards the tail
without understanding it. No per-view metadata travels to make routing work — the manifest
does not grow, the client router is one splat route, and the server zips segments against the
declaration it already holds. `posts/1/comments/10` is deliberately unrepresentable; path
templates that would allow it are a known extension, priced at a real router — pattern
matching, precedence, collision checks, templates in the manifest — and deferred until
something is worth that.

**An address is judged before anything runs.** A tail whose segment count disagrees with the
declaration is a not-found, the same judgment [[0093]] made with `needsRow`, generalized from
presence to arity. Context is still built before validation, so an invocation that named no
identity is never reported as a payload that failed.

**Identity travels in the address, data in the body, state in the query.** Every param
arrives as an opaque string the resolver interprets — Backlit never parses one. What changes
*which one* a view is about is a param; filters, sort order, a calendar's visible month are
state, carried in the query the host owns. A submission still cannot rewrite which record it
applies to, because identity still has no control.

**A relation fills its target's params.** `linkTo` stays a reference — a name would be a
string nothing checks — and `linkIdentifier` becomes a mapping from the row's keys to each
declared param: `linkTo: commentDetail, linkParams: { parentId: 'post_id', id: 'id' }`. The
declaration's tuple makes a missing param a compile error, a stronger gate than the literal
`true` it replaces. The thunk form survives for import cycles.

**Navigation names only complete addresses.** An entry in the manifest points at a view
without params, the inverse of the relation gate and the same rule [[0093]] could only state
as "there is no row to name in the manifest".

**A definition renders its own address, and the key is derived.** `updateComment.address({
parentId: '7', id: '42' })` — a method, not a getter, because an address does not exist until
its params are filled, and the argument is checked against the declaration like every other
gate. It returns the triple plus its **key**, the reference serialization as a string:
`comments/update/7/42`. The key is derived on demand and never carried on the wire — the
triple is canonical, and a second representation stored beside it would be a disagreement
waiting for a tiebreaker. The composite name (`customers.create`) retires in the address's
favor.

**Reserved keys never share an object with authored keys — so no sigil.** A `$kind`/`$resource`
prefix was considered and refused. The prefixes that exist elsewhere (Mongo's `$set`, JSON-LD's
`@context`, GraphQL's `__typename`) defend formats that mix system keys and user keys in one
object. Backlit's contract never does: [[0008]] puts authored rows under `data` and
configuration under `meta`, control channels ride headers, and param names live nested under
`params`, never spread beside `resource` and `view`. The invariant is the protection, and it
is now the rule: if a future feature genuinely forces a mixed namespace, that one spot earns a
sigil — not the wire format.

## Consequences

- **The decision deletes more names than it adds.** Two definition classes, two contexts, two
  registration methods, `needsRow`, and the `BacklitRowPage`/`BacklitCollectionPage` split all
  go; params, address, and key arrive. The glossary's retired-terms table is the map.
- **The wire sheds row identity.** `rowId?` on `ZoneNode`, `FormNode`, and the redirect
  outcome becomes `params?`; `ViewNode` and `ZoneNode` carry a `name`, not an `id`, per the
  glossary's identity rule.
- **Every relation authoring site changes shape.** `linkIdentifier: 'id'` becomes `linkParams:
  { id: 'id' }` — more to write for the single-id case, in exchange for the compile-time gate
  and shapes the old key could never say.
- **Hosts rewrite both route layers.** One catch-all with a splat tail on each side, replacing
  the two-route split; the address check becomes arity instead of presence.
- **Params are strings, plural.** The opaque-id stance survives unchanged; coercion stays the
  resolver's job, now over a record instead of one value.
- **The migration is a sweep, recorded here and executed separately** — contract, SDK, UI, and
  playground move together because the wire fields rename.

## What this does not settle

**Per-param validation at the door.** A declaration is names only; every value is a string
until the resolver says otherwise. Per-param schemas can layer onto the declaration later
without changing the address shape.

**Path templates.** Interleaved URLs remain deferred, with their price named above.

**Reaching a row from a table.** [[0093]] left it open and it stays open, rephrased: a list
still has no vocabulary for opening one of its own rows into a view whose params it could
fill. `orders/detail` accordingly still fakes it with `.first()` until the migration converts
it.

**Validating that a redirect or relation names a view that exists.** Unchanged from [[0093]]:
both are runtime not-founds.
