# 0138. Author the surface on the link target's address

- Status: Accepted
- Date: 2026-08-17

## Context

A link target must say which surface it opens in: the page, a modal,
or a drawer ([[0137]]). The target already splits into a fixed half
and a per-record half ([[0128]], [[0155]]), so the new member needs a
side, and the authoring needs a place.

## Decision

The surface is one contract type, `TargetMode`, with the members
`page`, `modal`, and `drawer`. `page` is the default reading of an
absent mode everywhere it appears — the member, the header ([[0136]]),
the navigate input — so `page` never travels.

On the wire, `mode` belongs to the view target's address half:

- It rides `LinkTargetAddress` or `VisitTargetAddress`, beside `resource` and `view`, and
  joins the registry deduplication key — the same view opened as a
  page and as a drawer are two identities, since they are two
  different things to do.
- It never rides the per-record value. A record cannot choose its own
  surface, because the node is built once for all records.

In the authoring, `linkTo` accepts `mode` in its options:
`linkTo(productDetail, [id], { mode: 'drawer' })`.

A standalone control uses `visitTo(productCreate, [], { text: 'New product',
mode: 'drawer' })` ([[0157]]). The builder separates `mode` from the shown
members at intake. Only a static presentation can contain `mode`. A
presentation callback cannot contain it because a record cannot change a
stable address field.

## Consequences

- Every link attachment and visit control carries the surface with no code of
  its own. The renderer passes `mode` into the navigation seam.
- A row click and a row action naming one view in two modes hold two
  registry members, which is correct and rare.
- The one home for the type keeps the header value, the context
  member, and the node member from drifting apart.
