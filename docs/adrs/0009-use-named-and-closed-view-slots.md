# 0009. Use named and closed view slots

- Status: Accepted
- Date: 2026-07-17

## Context

Web, mobile, and MCP renderers do not use the same layout. The protocol must define the
meaning of content, not its screen position.

## Decision

`ViewNode.slots` is an object with named properties. Slot names describe content meaning.
Do not use position names such as header, footer, or sidebar.

The slot list is closed so every renderer can support all protocol slots. The first slot
is `content`. Add a slot only when a node category needs it.

## Consequences

- Each renderer selects the position for a slot.
- A new slot is an additive protocol change.
- Each slot can restrict the node kinds that it accepts.
