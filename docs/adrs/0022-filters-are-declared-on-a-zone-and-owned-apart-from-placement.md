# 0022. A filter is declared on its zone and owned apart from its placement

- Status: Accepted
- Date: 2026-07-21

## Context

`table.setFilters()` put a filter on the table. Once zones ([[0021]]) own scope, that
location is wrong for the same reason coercion on the table was wrong ([[0019]]): the table
was the filter's owner only because it was once the whole page. A filter shown above a table
that sits inside a section inside a card is not the table's — the region is.

Two questions then separate: where a filter is declared, and where its control is drawn.
Collapsing them is what made `setFilters` look like a table concern.

## Decision

A filter is declared on the zone that scopes it — or on the view, which is the root zone
([[0021]]). Leaf nodes such as a table or a column never own filters; they render data and
may host a control, nothing more. `table.setFilters()` is removed, and nothing like it
returns to a leaf.

Declaration is shallow: a zone declares all of its filters in one place. Fields and columns
do not contribute filters that bubble up into the zone. The declaration is the single source
of truth for a filter's kind, its options and its label.

Ownership is separate from placement. The zone owns the filter — its declaration, its state,
its refresh boundary. Placement is a reference by name: a single control, or a whole bar, is
bound to a declared filter by its name and dropped wherever it should appear — a card
header, a column header, the top of the page. A placement names a filter; it never
redeclares one. This is the relationship a form has with its fields.

## Consequences

- The renderer needs no per-location filter logic: a control carries the identity of the
  filter it drives ([[0021]]), not a rule for where it lives, so it renders identically
  wherever it is placed.
- Because the declaration is the only source of truth, a placement is a single name; the
  kind and options come from the declaration automatically.
- Default is explicit placement — a declared but unplaced filter draws nothing. A
  convenience that promotes a leaf to a zone may auto-place a bar, but ownership stays on
  the zone.
- Declare-shallow is the settled position. The declare-deep alternative — fields
  contributing filters that aggregate on the zone — is rejected as the foundation, and
  remains at most an additive convenience later.
