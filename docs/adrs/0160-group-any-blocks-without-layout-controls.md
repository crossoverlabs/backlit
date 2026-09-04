# 0160. Group any blocks without layout controls

- Status: Accepted
- Date: 2026-09-04

## Context

The protocol must state which blocks belong together. The renderer cannot infer this
from adjacent blocks ([[0054]]).

The current `widget-group` accepts only widgets. It cannot group panels, tables,
lists, or another group. Dashboards then need each row to become a new block kind, or
they need columns and spans in the protocol. Both choices put screen layout in the
authoring API.

## Decision

Add a `group` block. Its content accepts any block or zone. It has no title, actions,
chrome, or layout properties.

```ts
export type GroupNode = {
  kind: "group";
  slots: { content: (Block | ZoneNode)[] };
};
```

The SDK exposes `group(content)`. The renderer tries to keep all children on one row
in equal tracks. It wraps them when its own container is too narrow. This arrangement
does not travel in the protocol.

A group can contain another group. Nested groups describe a set inside a set. They do
not add a column count, span, weight, or breakpoint to the API.

A section keeps its separate purpose. Its `content` and `aside` slots identify the
main flow and related flow. A group only says that its children belong together.

Keep `widget-group` and `widgets.group(content)` unchanged. Existing producers and
payloads must continue to work. Their removal or migration needs a separate breaking
change.

This decision supersedes the family-only group rule in [[0057]]. It does not change
the existing widget-group behavior.

## Consequences

- Authors can group panels, widgets, tables, lists, sections, and other groups.
- The group is a new protocol kind. A producer must not send it to an older renderer.
- Existing APIs and existing payloads do not change.
- The renderer owns track size, wrapping, and narrow-container behavior.
- A group adds no visual boundary. Its children keep their own presentation.
- Unequal main and related regions still use a section, not group layout settings.
