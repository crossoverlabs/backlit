# 0036. The manifest is the app-shell boot payload

- Status: Accepted
- Date: 2026-07-22

## Context

A renderer needs something to boot against before it requests any view — the frame around the
views, not the views themselves. It was tempting to make this a catalog of every resource and
view, but that catalog is both more than a shell needs and impossible to produce without
importing every resource, which is exactly what lazy loading avoids ([[0035]]).

## Decision

The manifest is what the app shell needs to come up, and no more: the app's preferences, such as
its colours and logo; the current user; and the navigation ([[0037]]). It is not a catalog of
resources or views. What a resource holds is discovered when one of its views is requested, not
enumerated up front. The manifest is producible from the app shell alone, without importing any
resource ([[0035]]).

## Consequences

- Boot stays cold: the manifest is answered without touching a resource module ([[0035]]).
- The shell has a fixed, small contract; new shell needs are added to the manifest deliberately,
  rather than by widening it into a dump of every resource.
- The user is per-request, resolved from the host's auth; preferences and navigation are static
  to the app.
- What a resource exposes is not advertised ahead of use; it is reached by requesting a view.
- The set is intentionally minimal — a shell needs little — and grows only as a concrete shell
  need appears.
