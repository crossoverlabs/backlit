# 0140. Size blocks by their container, not the viewport

- Status: Accepted
- Date: 2026-08-17

## Context

Any view can render inside a drawer or a dialog ([[0137]]), and the
same view still renders as a page. A block that adapts its layout to
the viewport lies inside a narrow surface on a wide screen: a 640px
drawer on a 1600px viewport reads as "large", so a section's aside
still tries to sit beside the content, and the two columns crush.

The datalist and the form-fields peers already sized by container.
The section's aside split was the holdout, on viewport breakpoints.

## Decision

A block that adapts to width adapts to its container's width. Each
adapting block declares itself a size container and writes its
breakpoints as container queries; no block reads the viewport.

The section is its own container, and its aside splits into a second
column at the container's `3xl` width — roughly where the old
viewport rule landed for a page beside the sidebar.

## Consequences

- A big view degrades inside a drawer exactly the way it degrades on
  a phone: the aside stacks under the content, peers wrap, tables
  scroll in their own box. Dialog capability needs no per-view opt-in
  ([[0137]]).
- The same rule serves every narrow surface that does not exist yet —
  a split screen, a widget embed — without revisiting the blocks.
- A block added later that reaches for a viewport breakpoint is wrong
  by this record, not by taste.
