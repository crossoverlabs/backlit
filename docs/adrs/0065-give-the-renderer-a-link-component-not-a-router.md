# 0065. Give the renderer a Link component, not a router

- Status: Accepted; withdraws the TanStack dependency in [[0044]]
- Date: 2026-07-28

## Context

The renderer depended on TanStack Router for a small set of operations. This made TanStack Router mandatory even though the host owned routing.

## Decision

The renderer receives one router capability: a `Link` component. The host supplies it through Backlit context.

`Link` receives a resource and view identity. It does not receive a URL. The host converts this identity to its own address format.

Current address data enters Backlit components through properties. `BacklitCollectionPage` receives its resource and view. `useArea` receives its resource. `BacklitNavigation` receives the active address.

## Consequences

- `@backlit/ui` does not depend on `@tanstack/react-router`.
- Backlit does not build or parse URLs.
- `useArea` becomes a manifest lookup without router access.
- A host without a router can provide a plain anchor component.
- A router-specific integration layer remains optional future work.
