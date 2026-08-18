# 0143. Register a table's state pair on one scope

- Status: Accepted; closes a gap the boundary rule of [[0126]] leaves open
- Date: 2026-08-18

## Context

A table can take a sorter binding and a paginator binding from different
scopes: a zone-scoped sorter with a view-scoped paginator. The reset rule
works per boundary ([[0126]]): the zone sort write removes the zone's
dependent state and refreshes the zone only. The view-scoped page is
outside that boundary, so it survives — a stale position over a reordered
result, the exact bug class the reset rule exists to prevent. No layout
needs the mix: the paginator that pages a zone's table belongs to that
zone. Every major data grid owns its sort and its page state in one
instance, which is the same constraint by construction.

## Decision

The table refuses a sorter and a paginator whose bindings name different
scopes. The refusal is a branded error at emit, naming both scopes.

The general rule stays with the author: any atom that defines a result and
any atom that depends on that same result must share one boundary. The
table enforces the one pair it owns; a zone-scoped filter over a
view-paged table is the same hazard, and the table cannot see filters.

## Consequences

- The stale-page state is unrepresentable through the table's own pair.
- A table inside a zone registers both atoms on the zone; a view-level
  table registers both on the view.
- An instance that legitimately needs the mix has not appeared. If one
  does, the refusal is the place to relax.
