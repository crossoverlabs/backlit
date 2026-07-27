# 0025. The node vocabulary is semantic, not positional

- Status: Accepted; refined by [[0054]] (2026-07-27)
- Date: 2026-07-22

## Context

Slots and nodes were drifting toward position — a header slot, a footer slot, a way to say
title on the left, actions on the right, filters floating. Every such placement invites the
next: more slots, then a columns API, then a grid. Layout combinations are unbounded; a
protocol that tries to express them opens an API surface with no natural end, and still
cannot match what a given design wants.

## Decision

A container earns a place in the protocol only when it carries meaning — what the content
*is* — never when it carries position — where the content sits. Meaning is a node; position
is the renderer's, expressed in CSS or a custom block. A section, a titled and
independently-actionable group, means something; a column, a grid cell, "these three side by
side" mean only placement and are refused. New slots open for new capabilities — an actions
slot when there is an action to place — never for new arrangements. This carries [[0009]]
from view slots to the whole vocabulary, and follows [[0002]]: declare only what a renderer
cannot infer.

When a layout is genuinely bespoke — a floating action menu, filters behind a drawer icon, a
hand-tuned form grid — the answer is a custom block on the frontend that reuses the
primitives, not a new protocol placement. The escape hatch keeps the shared vocabulary
semantic while leaving the last few percent fully expressible.

## Consequences

- The test for any proposed node or slot is one question: does it name meaning or position?
  Position is out.
- Renderers own all layout, and two renderers may place the same semantic content very
  differently ([[0009]]).
- Bespoke layout lives in custom blocks, never in the protocol.
- A node cannot express the relative arrangement of its children; when arrangement matters
  and is not semantic, it is a rendering or custom-block concern.

## Amendment (2026-07-27)

[[0054]] separates two things this record treats as one. Grouping — which nodes form a set — is
structure and belongs in the tree; arrangement — how that set is drawn — remains the renderer's, as
stated here. The test is unchanged, meaning against position; what is added is that naming a set is
meaning, so a container that says "these belong together" is admissible where "these three side by
side" still is not. Without that split, a renderer has to infer grouping from sibling order, which
is structure it was never given.
