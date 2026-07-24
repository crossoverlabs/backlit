# 0051. A view carries its own header

- Status: Accepted
- Date: 2026-07-23

## Context

A `view` node today is an id and a `content` slot of blocks ([[0009]], [[0032]]). It renders as
naked content: there is nowhere to say what the page *is*. A polished screen leads with a header —
a title and a line of description ("Availability" / "Configure times when you are available for
bookings.") — before any block. The renderer has nothing to render there.

The block does not fill this gap. Coss's table idiom mats the table with no title of its own; the
page, not the block, names the screen. So even with a titled block the page would still lack a
header, and a view with several blocks has no single thing to title it.

Two nearby things are also not this. Navigation carries a `label` per entry ([[0037]]), but that is
the menu's word for the destination, on a different surface; a view reached without the menu — a
detail view opened from a row — has no nav entry and still needs a title. And the `content` slot
holds block nodes ([[0009]]); a header is not a block, it is a fixed pair of strings the page chrome
renders, not an entry in an open, extensible list.

[[0002]] cautions against declaring what a renderer can infer. A title and description cannot be
inferred: they are authored presentation, the producer's statement about the page, not a shape read
off the data.

## Decision

A view carries its own header. `ViewNode` gains an optional `title` and `description` — scalar
fields on the node, not a slot, because a header is a fixed pair and not a list of nodes (the slot
form is reserved for block collections, [[0009]]). The producer sets them when it builds the view;
the renderer's page renders the title and description above the content blocks, and renders no
header chrome when both are absent.

The header is the view's own, independent of navigation. A nav `label` ([[0037]]) and a view
`title` may read the same word, but neither derives from the other: navigation is authored for the
menu, the header is authored for the page, and a view with no nav entry still has a header. This is
[[0037]]'s "authored, not derived" applied to the page surface.

## Consequences

- The collection page renders a title/description header; a detail view ([[0027]]) gets the same
  header for free, so a row-opened page is titled without a nav entry.
- The block stays untitled, matching coss's table idiom: the page names the screen, the block
  renders the data. The two do not compete for the title.
- A view and its nav entry can drift — two authored strings, two surfaces. That is the accepted
  cost of not deriving one from the other, consistent with [[0037]].
- `title`/`description` are optional, so existing views keep rendering; a view that sets neither
  renders exactly as before.
- The header is not extensible the way `content` is: adding a header action or a scope toggle is a
  later, separate decision about a toolbar, not a matter of dropping a node into the header.
