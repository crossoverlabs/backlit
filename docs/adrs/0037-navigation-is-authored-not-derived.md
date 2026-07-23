# 0037. Navigation is authored, not derived, and typed at the resource

- Status: Accepted
- Date: 2026-07-22

## Context

The navigation menu could in principle be generated from the registered resources and their
views. But deriving it means reading every resource, which imports every resource at boot and
defeats lazy loading ([[0035]]). Navigation also points at views, and a pointer is worth checking.

## Decision

Navigation is authored explicitly in the app, not derived from resources, so the shell is
describable without importing any resource ([[0035]], [[0036]]). Its entries are type-safe at the
resource level — an entry names a registered resource, and that name is checked — but the view
within an entry is not statically checked. A view that does not exist is caught when the entry is
followed and a request is served, not at authoring time. Recovering compile-time checking of the
view would mean lifting every view's identity into a type that spans the lazy boundary, and that
cost is not paid for the one place it would buy anything.

## Consequences

- Navigation is a small authored declaration, not a projection of the resource set, and it stays
  cheap to produce at boot ([[0036]]).
- A misspelled view in navigation surfaces at request time as a missing view, not as a type error.
- Resource-level typing catches the common mistake — naming a resource the app does not have —
  without the machinery that view-level typing would demand.
- The check is additive and can be tightened later without changing the shape; it is left off
  until it earns its cost.
