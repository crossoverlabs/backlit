# 0026. Define primitives, blocks, views, and zones

- Status: Accepted; layout-block rule withdrawn by [[0055]] and invariant derived by [[0056]] (2026-07-27)
- Date: 2026-07-22

## Context

The protocol has leaf values, renderable groups, and state scopes. These types need clear names and nesting rules.

## Decision

The protocol has three levels:

- Primitives are leaf values, such as fields.
- Blocks combine primitives and data into renderable units.
- Views and zones own state and refresh scope.

A zone cannot contain another zone. The view is the root zone. A table or widget is a block and does not own refresh scope.

Blocks can define more limits for their children.

## Consequences

- Wrap a block in a zone when it needs independent refresh.
- A nested zone is an authoring error and throws ([[0029]]).
- A block that shows a filter bar is a placement site, not a state scope.

## Amendment (2026-07-27)

This record no longer permits a zone inside a layout block. The protocol has no layout level. [[0055]] defines a container by authored slots. [[0056]] defines valid zone placement from those slots.

The no-nested-zone rule remains. It follows from [[0056]] because a zone has produced content, not authored content.
