# 0138. Author the surface on the link target's address

- Status: Accepted
- Date: 2026-08-17

## Context

A link target must say which surface it opens in: the page, a modal,
or a drawer ([[0137]]). The target already splits into a fixed half
and a per-record half ([[0128]], [[0129]]), so the new member needs a
side, and the authoring needs a place.

## Decision

The surface is one contract type, `TargetMode`, with the members
`page`, `modal`, and `drawer`. `page` is the default reading of an
absent mode everywhere it appears — the member, the header ([[0136]]),
the navigate input — so `page` never travels.

On the wire, `mode` belongs to the target's address half:

- It rides `LinkTargetAddress`, beside `resource` and `view`, and
  joins the registry deduplication key — the same view opened as a
  page and as a drawer are two identities, since they are two
  different things to do.
- It never rides the per-record value. A record cannot choose its own
  surface, because the node is built once for all records.

In the authoring, `mode` sits in `linkTo`'s presentation bag —
`linkTo(productCreate, [], { text: 'New product', mode: 'drawer' })` —
because a second trailing options bag reads worse than one. The
builder splits the bag at intake: `mode` is stored apart from the
shown members, so `TO_NODE` and `VALUE_FOR` each emit their own half
untouched. Only the value form of the bag can author it; the function
form's type has no `mode`, which states the rule structurally rather
than by documentation.

## Consequences

- Every position that places a link — an action bar, a row action, a
  picker's create entry ([[0139]]) — carries the surface with no code
  of its own: the complete node travels, and the renderer passes
  `mode` into the navigate seam.
- A row click and a row action naming one view in two modes hold two
  registry members, which is correct and rare.
- The one home for the type keeps the header value, the context
  member, and the node member from drifting apart.
