# 0043. The frontend loads progressively against a generic cold skeleton

- Status: Accepted; the held-content clause was not implemented — the code deliberately drops previous data across a change of address
- Date: 2026-07-23

## Context

The manifest boots the shell ([[0036]]) and each view is produced per request ([[0033]]); the
client fetches them independently. A page could wait for everything and reveal itself whole, or
reveal its frame at once and let each part arrive on its own.

## Decision

The frontend loads progressively, by region. The shell paints immediately; each data-bound
region — the navigation, the view outlet — fills in on its own, and one region's pending or
failure never blanks the others. There is no global gate. The cold-load placeholder is generic:
a view is a producer whose block shape is unknown until the node arrives ([[0033]]), so a
shape-matched skeleton cannot be drawn ahead of the response. Held content, not a placeholder, is
what makes navigation feel immediate — the previous view is kept while a state change within the
same view reloads (a single-zone request, [[0023]]), and dropped when the address changes to a
different view (a whole-view request), so a new URL never shows the old view's content.

## Consequences

- A slow or failed region degrades in place — a failed view is a not-found or error in the
  outlet, a failed manifest a diminished nav — never a blank page.
- The generic skeleton follows from the producer model ([[0033]]): knowing a view's shape before
  fetching it would require the manifest to catalog views, which it refuses ([[0036]]).
- Keeping previous content is scoped to same-view state changes; across views it is dropped, so
  the URL and the content never disagree. This mirrors the two request shapes of [[0023]].
- Responsiveness comes from cache and held content, not from guessing a view's shape.
