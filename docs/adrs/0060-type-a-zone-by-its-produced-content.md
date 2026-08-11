# 0060. Type a zone by its produced content

- Status: Accepted; typing location defined by [[0061]] (2026-07-27)
- Date: 2026-07-27

## Context

A widget group accepts widgets. It must also accept zones that produce widgets without accepting zones that produce other block kinds.

## Decision

A zone is generic over the content that it produces. A zone that produces a widget is valid where a widget is valid. A zone that produces a table is not valid in a widget group.

The SDK must infer the produced type from the zone callback. This record did not define the final zone node structure or producer API.

## Consequences

- One zone can produce several widgets, or several zones can each produce one widget.
- Family-typed slots keep their restrictions.
- Type inference through zone callbacks is required.

## Amendment (2026-07-27)

[[0061]] puts this generic type in the SDK, not in protocol data. `ZoneBuilder<Produces>` rejects an invalid family at authoring time. The protocol zone node is not generic.

Inference works for one node, several nodes, and asynchronous callbacks. The same authoring boundary rejects a zone inside a zone.
