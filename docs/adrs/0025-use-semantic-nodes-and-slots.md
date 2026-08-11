# 0025. Use semantic nodes and slots

- Status: Accepted; refined by [[0054]] (2026-07-27)
- Date: 2026-07-22

## Context

Layout options have no fixed limit. If the protocol defines positions, it must continue to add slots, columns, and grids.

## Decision

A protocol node or slot must describe what content is. It must not describe where content appears. The renderer controls position with CSS or a custom block.

A section has meaning and can be a node. A column or grid cell defines only position and is not a protocol node. Add a slot only for a capability, such as actions.

Use a custom frontend block for a special layout. The block can reuse standard primitives.

## Consequences

- A proposed node or slot must describe meaning, not position.
- Different renderers can arrange the same content differently.
- Special layouts remain outside the shared protocol.

## Amendment (2026-07-27)

[[0054]] separates grouping from arrangement. A group defines which nodes belong together and is protocol structure. The renderer controls how the group appears.
