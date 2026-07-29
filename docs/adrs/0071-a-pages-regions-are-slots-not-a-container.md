# 0071. A page's regions are slots on the section, not a container

- Status: Accepted
- Date: 2026-07-29

## Context

Every admin record page worth copying puts the record's activity down the middle and the record's
identity beside it — a customer's contact details, addresses and standing in a column that holds
still while the timeline scrolls past. [[0025]] refuses arrangement, so none of it was expressible,
and the honest cost was a record page that read as one stacked column of cards.

The obvious answer is a container: a **panel group**, named for the family it holds exactly as a
widget group is, arranging panels the way a widget group arranges widgets. It was proposed and it
does not survive [[0057]]'s own test.

[[0057]] admits a group when the *family's nature* determines the arrangement. Widgets qualify —
small, self-contained, equally weighted, so they tile, and the group needs no knob to say so. Panels
have no such nature. One holds a table, the next holds a line of text; nothing follows from
panel-ness. So a panel group could not stay knob-free: it would need `columns`, or weights, or a
name per arrangement, and that surface has no end. Two columns, then sixty-forty, then three, then
sticky, then a breakpoint. Each request is legitimate and each one puts a screen in the payload.

The second idea was a slot on the view. That fails on the evidence: a record page's figures span the
full width and the split begins *below* them, which a view-level region cannot express because it
would run alongside everything.

## Decision

**A section carries a second region.** Beside `content` it declares `aside`, and a section with
nothing in it is the full width — which is most of them.

```ts
slots: {
  content: (Block | ZoneNode)[]
  aside?: (Block | ZoneNode)[]
}
```

**These are regions, not places.** `content` is the band; `aside` is what belongs beside it rather
than in it. One surface sets them side by side, another stacks them, and a reader with no screen at
all takes the band first and the aside second. `main`/`aside` names roles; `left`/`right` and
`columns: 2` name positions and stay refused.

**The reasoning is which vocabulary stops growing.** The list of semantic regions on a record page is
short and stable — every admin panel converges on the record's activity and the record's identity.
The list of arrangements is unbounded. Growing by adding slots to a closed, named set is a trade
worth taking against growing by adding knobs to a container.

**It goes on the section rather than the view** because a page is bands, and each band decides for
itself. A full-width strip of figures above a split region is two sections, which is what the
reference screens actually do. Putting it on the view would have made the split a property of the
whole page.

**Nesting follows for free.** A section inside another section's `content` is a smaller band with its
own optional heading and, if it needs one, its own aside. Subdividing a region needs no new node.

## Consequences

- **No panel group exists, and none should.** A run of panels in a section already *is* a group of
  panels — the section gives them their rhythm and [[0070]] gives each its surface. The node would
  have earned nothing but a layout knob.
- **The cost is named: a genuinely new region is a protocol change**, not something an author
  composes. That is accepted because regions are few and move slowly, where arrangements are many
  and move fast. If a third region is ever wanted, it arrives as a slot with the screens that justify
  it, the way [[0009]] always intended slots to arrive.
- **A zone may sit beside a band.** The aside is an authored slot like any other, so the walk that
  finds a zone descends both regions, and a zone in the aside is addressable and registers its id on
  every request the same as one in the band.
- **[[0025]] is refined rather than weakened.** Its test is unchanged; what this adds is that a
  *named semantic region* is the sanctioned way out, where the escape hatch was previously only a
  custom block. A grid API is still refused, and so is a `columns` property on anything.
- **A stat strip above a split page is expressible**, which is the shape every record page in the
  reference set actually has and which nothing before this could say.

## What this does not say

It does not decide how wide an aside is, whether it sticks, or where it goes when the screen is
narrow. All of that is one surface's answer and never reaches the wire.

Nor does it give the view its own regions. A view holds sections and sections hold regions; if a
page-level banner or footer ever needs saying, that is a view slot argued on its own evidence.
