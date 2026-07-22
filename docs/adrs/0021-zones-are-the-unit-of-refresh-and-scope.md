# 0021. Zones are the unit of independent refresh and scope

- Status: Accepted
- Date: 2026-07-21

## Context

A page is not always refreshed whole. A dashboard shows several widgets that must reload
independently — apply a filter to one and only it requeries — and two tables on one page may
filter on the same field yet mean different things. Nothing in the model named the region
that owns such a boundary, so the table, being the largest thing we had, kept accreting the
state.

Refresh scope, filter scope and addressability turned out to be one boundary seen three
ways. Kept separate, they invite a page-global filter bag that two same-named filters
immediately collide in.

## Decision

A zone is the unit of independent refresh and scope: an addressable region of a view that
can reload on its own, owning the state (filters, sort, pagination) that scopes what it
reloads with. The view is itself the root zone; page-level state is root-zone state.

A zone is identified by a stable, author-given id, and carries that id and its current state
on the wire — never a URL or a route. This is [[0004]] applied to refresh: a zone that wants
reloading carries identity, and the host builds the address. Because the id is identity and
not position, a zone can move within the tree without changing what addresses it.

One boundary does three jobs — the refresh unit, the state scope, and the thing a host
namespaces. Whether two tables share a filter or hold independent ones is therefore decided
by whether they sit in one zone or two: the same grouping that decides whether they refresh
together.

## Consequences

- Same-named filters cannot collide; they are scoped by zone identity, so two zones'
  `status` are two different things structurally, not by convention.
- A zone's callback can be evaluated on its own, so the producer can requery one region
  without running the rest of the view.
- Zone ids must be stable and author-given; deriving them from tree position would break
  addressing the moment the tree is restructured.
- Any host that refreshes part of a page builds the address from the zone's identity,
  keeping the protocol routing-free ([[0004]]).
