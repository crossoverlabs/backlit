# 0059. Interaction chrome is the renderer's; a zone is earned by fetch-affecting state

- Status: Accepted
- Date: 2026-07-27

## Context

A section ([[0057]]) is a titled node with a slot, which is exactly the shape that accretes features.
The requests arrive in a predictable order: collapse it, link to it, hang an action off it. Each one
sounds like it needs something on the wire, and the tempting shortcut is a single rule — anything
interactive is a zone, because the zone is the node that owns interactive state.

That rule is wrong three separate times, and the three cases have nothing to do with each other. Left
unseparated they produce zones wrapped around content that never queries, which is the expensive
mistake in the opposite direction.

## Decision

**Collapse, expansion, anchors, sticky headings and hover affordances are the renderer's, and never
reach the wire.** None of them changes what is fetched. Where the state lives — component state,
`localStorage`, nothing at all across a reload — is the renderer's choice, and two renderers may
answer differently for the same payload.

**A deep link is not a zone address.** [[0021]]'s addressability is the host building a *refresh*
address from a zone's id, and that record is explicit that a zone carries identity and state on the
wire, "never a URL or a route" ([[0004]]). An anchor is a document fragment: the renderer slugs a
section's title or assigns its own. Putting an authored id on a node so a URL can target it would be
routing entering a routing-free protocol through the back door.

**An action does travel, but a node gaining an actions slot is not a node changing tier.** Actions
are producer-declared and belong on the wire; when the action node exists, a section that should
carry actions gains an `actions` slot, which is precisely how [[0009]] says new slots arrive — with
the node kind that makes them meaningful.

What remains is the actual test:

> **A node becomes a zone only when it owns state that changes what is fetched** — filters, sort,
> pagination ([[0021]], [[0022]]).

That is a data question. No amount of interactive chrome moves the answer, and no interactive
affordance is evidence for it.

## Consequences

- The reverse error is the one this prevents, and [[0056]] already prices it: composition runs on
  every request including partials, and a zone with no state of its own reloads exactly when the view
  reloads. Wrapping a section in a zone because it is interactive buys a refresh boundary and a
  callback that can never be usefully targeted.
- Sections stay cheap. A page of ten titled sections is ten chrome nodes, not ten refresh boundaries,
  and a partial request walks past them without touching a callback.
- The rule generalises past sections. Any future chrome node — a tab strip, a disclosure, a stepper —
  is decided the same way, so this does not have to be re-argued per node kind.
- Collapse state is not shareable through a link unless the renderer chooses to put it there, which
  is the intended outcome: it is a property of one person's screen, not of the view.
- [[0057]]'s section is bounded by this record. It grows by gaining slots when new node kinds justify
  them, and it never grows into a host.
