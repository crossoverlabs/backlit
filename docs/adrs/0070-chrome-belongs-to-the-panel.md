# 0070. Chrome belongs to the panel; a section is a band of the page

- Status: Accepted; inverts [[0057]]'s chrome clause
- Date: 2026-07-29

## Context

[[0057]] settled the container pair by saying a *section is chrome* — it names and delimits a region
— and a *group is chromeless*. That held while the only screens were a table under a heading and a
row of figures. The first real record page broke it.

Two things were wrong at once, and the second is the one that mattered.

The vocabulary put chrome on the wrong node. Every admin screen worth copying — Shopify's settings
and record pages are the reference here — is a *chromeless titled region holding bordered cards*.
[[0057]] had it exactly backwards: the region carried the border and nothing carried the card.

And every block drew its own surface. The table wrapped itself in a frame, the stat in a card, the
properties list in a frame. A page was therefore a pile of cards with no hierarchy between them,
four figures read as four separate cards where they are one strip, and the moment anything held
anything else the content was boxed twice. The screens this was measured against have one card
holding several things — that shape was not expressible at all.

Underneath both is a disposition that this record settles. Backlit's block vocabulary is not kept
minimal and generic; it grows with **purpose-built blocks**. A rich library where each block knows
what it is for beats a small set of general containers that every screen has to work around. The
records that refuse things — [[0025]] on arrangement above all — still bind, and they bind on the
question of whether a node names *meaning*; they were never an argument for having fewer nodes.

## Decision

**A panel is the bounded thing on a page, and the only node that draws a surface.** An order's
totals, a customer's contact details, a list of settings — the unit a reader takes in whole, and the
unit that later carries affordances of its own. The surface is how boundedness is shown, not what
the node means; a panel earns its place because *it is the thing you act on*, which is why the
overflow menu and the edit affordance will hang off it and not off a section.

```ts
export type PanelNode = {
  kind: 'panel'
  header?: {
    title: string
    description?: string
    icon?: string
    badge?: { label: string; tone?: Tone }
  }
  footer?: { text: string; icon?: string }
  slots: { content: (Block | ZoneNode)[] }
}
```

**A section is a band of the page and draws nothing.** It gives a run of content vertical rhythm and
a heading when one is worth having. Its title becomes **optional**, which [[0057]] refused on the
grounds that "an untitled section is a wrapper that says nothing". That argument fails once the
section is the spacing primitive rather than the chrome: the figures across the top of a record page
are one band and naming them adds nothing. A section holding a section is how a band is subdivided.

**A section organises a page; a panel bounds a thing on it.** That is the whole difference, and it is
why only a section splits into regions ([[0071]]).

**No other block draws a surface, and padding belongs to the block.** A table put in a panel runs
edge to edge; a datalist sits inset. Each block knows what spacing it needs and the panel knows
none, which is what stops a table being both boxed and indented by a container that cannot see it.

**A widget group draws one strip.** This is not an exception to the rule but an application of it:
the *set* is the bounded thing, not each figure, so the surface is drawn once around the whole strip
with rules between the figures. A dozen numbers is one card and not a dozen. The nodes did not
change — this is entirely how they are drawn.

**A panel's header and closing line nest rather than flatten.** A header is a title with things that
read *with* it — a quieter line, an icon, a badge giving the panel a standing — and a closing line is
text with an optional icon. Each nests under the part that cannot be left out, so a badge with
nothing to qualify and an icon with nothing to sit against are unwritable rather than caught late.
The builder puts the required part first and the rest in options after it, which is the same shape a
stat's description already uses:

```ts
panel(content)
  .useHeader('Payout', { icon: 'payments', badge: { label: 'Draft', tone: 'warning' } })
  .useFooter('Rates are estimated', { icon: 'info' })
```

An icon is a token the client resolves and never a glyph; a badge's tone is a meaning and the theme
picks the colour.

**A callout draws its own tinted surface**, because a notice that did not stand out from what
surrounds it would not be read. It is the one block whose surface is what it is for.

## Consequences

- **[[0057]]'s chrome clause is inverted**; its naming rule is untouched and is what killed the
  panel group ([[0071]]). Sections stay non-hosts, and everything [[0059]] says about collapse,
  anchors and hover being the renderer's still holds of them.
- **A panel holds everything it has on one inner surface.** Two boxes side by side are two panels.
  An earlier draft gave every child its own box, which read as a card of cards and pressed a notice
  flat against the heading above it.
- **A bare table now draws no border**, so a list view puts its table in a panel. This is a
  one-line change per view and it makes the surface authored rather than assumed.
- **Nesting stops doubling up.** A panel in a panel is still writable and still a mistake; nothing
  else boxes twice, because nothing else boxes.
- **The vocabulary is expected to grow.** A record page wants a timeline, a media block, an empty
  state, an activity feed. Each arrives as its own block when a screen needs it, and the test each
  must pass is [[0025]]'s — does it name meaning or position — not whether the set is small.

## What this does not say

It does not settle a panel's own affordances. The overflow menu and the edit pencil both want the
action node first, and neither is guessed at here — the header carries what a panel *says*, not what
can be done to it.

Nor does a panel's closing line answer the emphasis [[0069]] left open. That is a totals row wanting
to read heavier than the lines it sums, which is a table's concern and lands in [[0073]]'s footer;
this line is prose under a panel, not a summary of anything inside it.

Nor does it reopen [[0025]]. The panel is admissible because a bounded, separately-actionable unit
is a thing rather than a place; a node distinguished by weight alone would still be refused, and
[[0057]]'s reasoning about why *section* and *group* could not be told apart by weight is exactly
why this pair can be told apart by what they are for.
