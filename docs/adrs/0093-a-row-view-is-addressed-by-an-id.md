# 0093. A row view is addressed by an id, and a relation leads to one

- Status: Accepted; settles the row-view question [[0077]] parked; row vocabulary superseded by [[0094]]; relation thesis replaced by [[0097]]
- Date: 2026-08-03

## Context

[[0077]] parked this precisely: "a view addressed by an id, which Backlit does not have. Views
today are collections, addressed as `resource/view`; a row view would be `resource/view/:id`,
with the id reaching the resolver through a context that carries it as a required value. The
hole is already visible in the playground, where `orders/detail` calls `.first()` because
there is no id to ask for."

By the time forms shipped, four things were pointing at the same hole. [[0091]] and [[0092]]
each recorded that a redirect can name a row and nothing can address one. `orders.detail` was
still showing the most recent order whatever it was asked for. And every relation in the
protocol has always carried a `linkIdentifier` — the remapper validates it, refuses a related
record without it — which no renderer could use, because there was nowhere for it to lead.

An edit form raised the question the create form never had to answer: which row does this
submission apply to? A submission is what the form's controls hold, and identity has no
control — nobody types it — so it was never going to be in the payload, and the draft the
form opens with is a separate matter that seeds controls and nothing else ([[0087]]).

## Decision

**A row view is registered as one, and its resolver is told which row.** `resource.rowView()`
returns a `RowViewDefinition`, and its resolver receives a `RowViewContext` whose `rowId` is a
required value — [[0077]]'s own words. A screen that exists to show one row is written as
though it always has one, because it does.

**An action invoked against a row is registered the same way**, for the same reason:
`resource.rowAction()` hands its handler a `RowActionContext` with the row required. The two
are symmetric because they are the same fact on either side of a submission.

**Identity travels in the address; data travels in the body.** `resource/view/:id` and
`resource/actions/action/:id`. The payload is what the controls hold and nothing else, which
is also the safer half of the split: the schema validates what was typed, and which row it
applies to is not something a submission can rewrite. A row action's schema never mentions the
row.

**An address is judged before anything runs.** Both definitions expose `needsRow`, and a host
answers a row view reached without an id, or a collection view reached with one, as a
not-found. Inside, `execute` builds the context before validating, so an invocation that named
no row is never reported as a payload that failed validation.

**`needsRow` carries the type distinction as well.** A row definition narrows it to the literal
`true`, and `boolean` is not assignable to `true` — which is what stops a collection view being
passed where a row view is required. It is the flag a host already reads, doing a second job,
rather than a phantom member added to make the class nominal.

**A relation names the row view it leads to, by reference.** `fields.ref('customer', { linkTo:
customerDetail, displayKey: 'name', linkIdentifier: 'id' })`. A name would be a string nothing
checks; the reference means a collection view cannot be pointed at. The resource comes from
the view, so it is not restated. `linkTo` also takes `() => customerDetail`, read at emit
rather than at module evaluation, which is how two resources that point at each other survive
being an import cycle.

**A `ref` renders as a link; a `has` renders as text.** The direction decides it: a ref is one
record and reaching it reads naturally, while a has is a set whose members may be many, and a
long run of links is noise. Its target still names a row view, so making them reachable later
is a change in one component.

**The renderer gains a second page.** `BacklitRowPage` beside `BacklitCollectionPage`, both
over one implementation. Two components rather than one with an optional id, because a route
knows which of the two it matched and the row is required in one of them.

## Consequences

- **A relation is finally usable.** The identifier every `ref` has carried since relations
  existed now has an address to complete, and every relation on every screen became a way to
  reach a record without any authoring change beyond naming the view.
- **The keys a relation names stay unchecked.** Only a `Resource` carries its field names as
  types, and taking one alongside the view was refused: a second reference to write, for a typo
  the remapper already reports at emit.
- **Relations import across resource modules.** `defineApp` keeps resources behind lazy loaders
  so a request loads one; a relation by reference pulls its target's module in with it. That is
  the price of the type gate, and the thunk form defers only evaluation order, not the import.
- **The page header had to learn about rows.** It reads the view through the same request the
  page does — which on a row view is a different address, and asking for the collection one
  answers not-found. A row view rendered with no title until the shell passed the row down.
- **`execute` and `attempt` take a second argument** that means nothing to a plain action. The
  alternative was a separate calling convention per kind, which would have split every host's
  invocation path in two.

## What this does not settle

**Reaching a row from a table.** A row view is addressable and a relation leads to one, but a
list still has no way to open its own rows — `customers/list` cannot reach `customers/detail`.
That is the row-link vocabulary a table needs, and it is the next thing this makes possible.

**`orders/detail` is still a collection view calling `.first()`.** It can be converted now, and
was left alone deliberately: it is reachable only from the navigation, and a row view cannot be
a navigation entry — there is no row to name in the manifest. It converts when a table can link
to it.

**Validating that a redirect or a relation names a view that exists.** `ctx.redirect('customers',
'detail', id)` compiles against a view that was never registered, and a relation's `linkTo` is
checked for being a row view but not for being reachable. Both are runtime not-founds.
