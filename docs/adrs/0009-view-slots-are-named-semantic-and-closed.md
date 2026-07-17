# 0009. View slots are named, semantic and closed

- Status: Accepted
- Date: 2026-07-17

## Context

`ViewNode.slots` started as an array of nodes. An array is an ordered list of children,
which is not what a slot is — and calling it `slots` promised addressable positions that
the type could not deliver.

A view is the main thing a page displays, and the same view must render across web, mobile
and MCP. Those renderers do not share a layout: a web renderer puts a view's actions in
the page header, a mobile renderer draws them as a floating menu. Only the renderer knows
where something goes; the protocol knows what it is.

## Decision

`slots` is an object with named keys. Names are semantic — what the content *is* — never
positional. `header`, `footer` and `sidebar` are positions wearing semantic clothes and
are rejected: a renderer without that layout must either fake it or silently ignore it.

The vocabulary is closed. A fixed set of keys, not `Record<string, Node[]>`, so a renderer
can guarantee it handles every slot the protocol can produce.

Today that is `content` alone, because `TableNode` is the only node kind. Further slots
arrive together with the node kinds that make them meaningful — `actions` when there is an
action node to put in it.

## Consequences

- Renderers map meaning to placement, and two renderers may place the same slot very
  differently. That is the point.
- Adding a slot is additive.
- Slots will not all accept the same union — `actions` should hold action nodes, not
  tables. Slot-specific value types are expected, in the same spirit as
  [0006](0006-ref-and-has-differ-structurally.md).
- A single `content` slot buys nothing over an array today. It is the shape that grows
  correctly, adopted before payloads exist rather than after.
