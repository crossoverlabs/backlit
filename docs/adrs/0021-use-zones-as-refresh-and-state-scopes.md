# 0021. Use zones as refresh and state scopes

- Status: Accepted; response state withdrawn by [[0061]] (2026-07-27); zone address
  and namespace changed by [[0208]] (2026-10-01)
- Date: 2026-07-21

## Context

A view can contain regions that refresh independently. Each region also needs its own filter, sort, and page state. Without a named scope, controls with the same name can conflict.

## Decision

A zone is an addressable region that can refresh independently. It owns the state for its content. The view is the root zone and owns page-level state.

Each zone has a stable name that the author defines. The web host uses this name to create an address. The protocol does not include a URL or route.

The same boundary defines refresh, state scope, and the namespace that the host uses. Content in one zone refreshes together. Content in different zones has separate state.

## Consequences

- Controls with the same name do not conflict across zones.
- A producer can process one zone without processing the complete view.
- Zone names must not depend on tree position.
- The host creates addresses from zone names.

## Amendment (2026-07-27)

[[0061]] keeps the zone name in the node. A partial response needs this name so that the client can replace the correct region. Controls also use the name as their state namespace.

The response no longer includes a copy of zone state. [[0023]] makes the URL the source of filter, sort, and page state. A control includes resolved values that it needs, such as the current page and total count.
