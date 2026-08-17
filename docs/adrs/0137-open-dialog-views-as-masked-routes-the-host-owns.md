# 0137. Open dialog views as masked routes the host owns

- Status: Accepted
- Date: 2026-08-17

## Context

Any view must be able to open in a dialog or a drawer over the current
page — a create form over the list it adds to ([[0136]]), a picker's
"create new" over the form being filled. Four properties were fixed
before the mechanism:

- The dialog has its own URL: the view's real address, not a URL-less
  overlay.
- A fresh load of that URL renders the view as a plain page.
- Closing is one step of history back.
- The page under the dialog stays mounted, its typed input intact.

Two mechanisms were tried and rejected:

- **Navigate the router to the dialog view's route.** The router's
  outlet then replaces the current page — routers render one location,
  and keeping a previous sibling route mounted is not supported.
- **`pushState` behind the router's back.** The renderer pushes the
  dialog URL itself and keeps the page mounted. Rejected after
  building it: the router no longer owns the URL, so the search-state
  adapter breaks in both directions — its read hook runs outside the
  router's provider, and its writes resolve against the page the
  router still believes in.

## Decision

A dialog open is one masked navigation that stays on the current
location, made by the host's own router through the `navigate` seam:

- The `navigate` adapter's input carries `mode` ([[0138]]). For
  `modal` and `drawer` the host navigates to the current location with
  the dialog target in history state, and masks the URL as the dialog
  view's address with `unmaskOnReload`. The router never leaves the
  page's route, so the page stays mounted and its search state stays
  the router's to read and write.
- The state member is a stack, bottom first, and every history entry
  snapshots the whole stack. Opening a dialog over a dialog pushes an
  entry with a longer stack; back pops to the shorter one; a fresh
  load has no state and the mask URL renders as a page.
- The host renders the stack with the component the renderer ships.
  The stack nests: each member renders inside the popup below it, so
  the dialog primitive counts the depth itself — a lower drawer steps
  aside under the one above, and escape and backdrop reach the
  top-most dialog alone. Closing, from any member, is one step of
  history back.
- Inside the stack the renderer provides the surface ([[0136]]) and
  the close control; the view inside renders through the same page
  component a route uses, and its title and description become the
  dialog's header.

Backlit owns the components and the seams; the host owns the router
work. A host on another router implements the same navigation with
whatever its router offers — the properties above are the contract,
the masking is one router's way to them.

## Consequences

- Every view is dialog-capable with no opt-in, because a dialog is
  only a surface: the same address, the same fetch, the same page
  component. What a big view needs to degrade inside one is a layout
  rule, not a dialog rule ([[0140]]).
- Opening and closing are state-only navigations on an unchanged
  route: the page re-renders and never remounts, so uncontrolled
  inputs keep their typed values through a dialog's whole life.
- A redirect from inside a dialog needs no close step: the dialog
  lives in the location's state, and any location change ends it.
- Copying the URL mid-dialog shares the view as a page — masking data
  dies outside the local history stack.
- The renderer's stack component keys members by index, which holds
  because the stack only grows and shrinks at its end.
