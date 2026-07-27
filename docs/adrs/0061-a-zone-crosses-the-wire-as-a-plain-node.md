# 0061. A zone crosses the wire as a plain node carrying its id

- Status: Accepted
- Date: 2026-07-27

## Context

[[0060]] settled that a zone is typed by what it produces and deliberately left the node's own shape
open, to be fixed "with both a container and a zone in hand". Reaching for the zone showed that the
record admits two readings, and that both are load-bearing sentences in it:

- *"A zone is generic over what it produces, and is admissible wherever that production is"* — the
  zone is a node, and it sits in the slot.
- *"What sits in the slot, once the callback has run, is whatever the callback produced"* — the zone
  is erased by the time anything serializes, and the slot holds the widget.

Both were built. The first, taken to the protocol, yields a generic `ZoneNode<Produces>` and a
`Slot<Family>` alias threaded through every content slot, so the wire re-states the family constraint
in type parameters. The second yields no node at all and an identity stamped onto whatever the
callback returned.

Each is wrong, and they fail for the same reason: both assume the authoring types and the wire types
must say the same thing. They do not. The producer runs before anything is serialized, so a
constraint the SDK has already enforced does not need restating on the wire — and *cannot* be
enforced there, because a renderer parses JSON and holds no type parameter at runtime.

[[0021]] has a related defect of a different kind. It asserts that a zone "carries that id and its
current state on the wire" as a single clause, with no derivation for either half. One half turns out
to be necessary and the other to have no consumer.

## Decision

**The wire node is plain. The generic is the SDK's.**

```ts
export type ZoneNode = {
  kind: 'zone'
  id: string
  slots: { content: Block[] }
}
```

The family constraint of [[0060]] is enforced where authoring happens: `ZoneBuilder<Produces>` carries
the type parameter, and a zone producing a table is refused from a `Widget[]` slot at the call site,
before a node exists. What crosses the wire is the result of that check, not the check.

Content slots widen by plain union, because a boundary may stand where a member may:

```ts
ViewNode.slots.content:        (Block | ZoneNode)[]
SectionNode.slots.content:     (Block | ZoneNode)[]
WidgetGroupNode.slots.content: (Widget | ZoneNode)[]
ZoneNode.slots.content:        Block[]
```

The last line is not an omission. `ZoneNode` stays **out** of the `Blocks` registry — a zone is a
host, not a block, exactly as [[0055]]'s table has it — so `Block` excludes it and a zone cannot
appear in a zone's produced slot. [[0056]]'s no-zone-in-a-zone invariant becomes a property of the
types rather than a rule anything has to check.

**A zone carries its id, and does not carry its state.**

The id is necessary, for a reason [[0021]] never gives. A partial response is one zone's content, and
the client has to know which region of the rendered tree it replaces; the only thing that can tell it
is a boundary the whole-view payload already marked. The same marker scopes the controls inside it,
so a filter writes `orders.status` rather than `status` ([[0023]]) by reading the boundary it sits in
rather than by carrying a zone name of its own ([[0022]]).

Nothing else can supply this. The URL cannot — a zone at its default state has no keys in it. Static
metadata cannot — [[0056]] allows composition to fetch, so a view's zones are not always knowable
without a query.

The state clause is withdrawn. [[0023]] makes the URL the single source of truth for page state, and
echoing that state back in the response makes a second copy of it that nothing reads. The case that
looks like it needs one is a producer clamping what it was asked for — page 99 of a three-page
result — but what the UI needs there is the resolved page and the total, so a pagination control can
draw itself. That is rendering data belonging to the control, and it travels on the control.

## Consequences

- The protocol gains one node and four lines. No type parameter crosses the wire, and a host reading
  the payload sees `kind: 'zone'` and dispatches on it like any other kind ([[0020]]).
- The two tiers are allowed to disagree in a specific, bounded way: the wire admits any zone in a
  widget group, and the SDK admits only a widget-producing one. This is the general shape — the wire
  is a serialization and may be looser than the authoring surface — and it is what keeps [[0057]]'s
  narrowing meaningful without a generic protocol.
- A partial response is the zone node itself, so it carries its id by construction and [[0056]]'s
  "bare zone node" is literal.
- Independent loading and error states are possible, which is most of the reason zones exist. The
  no-identity alternative — always request the whole view, have the producer re-run only the
  callbacks whose state changed — was considered and fails here: it cannot spinner one widget, and it
  pays the full payload on every filter change.
- [[0060]] is unchanged in substance. A zone is still typed by what it produces; this record says the
  typing is the SDK's job and names where the erasure happens.
- What is still open: whether a zone declares its filters before or after the callback runs, and the
  producer API [[0056]] left open. Neither is touched here.
