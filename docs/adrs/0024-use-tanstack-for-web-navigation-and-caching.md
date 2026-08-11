# 0024. Use TanStack for web navigation and caching

- Status: Accepted
- Date: 2026-07-21

## Context

The web client renders protocol nodes and refreshes zones independently. It needs browser navigation, history, and a cache.

## Decision

The web client owns the Backlit protocol. It does not use Inertia. Inertia selects a page component for each response, but Backlit uses one protocol renderer.

The client does not own a second route tree. The server continues to compose routes and data.

TanStack Query manages cached zone data and refresh. Each key includes the view, zone name, and zone state. TanStack Router manages the URL and search state through one catch-all route. Query is a cache and is not a router.

## Consequences

- Navigation updates the URL, and query keys use that state.
- Each zone maps to one query.
- The cache treats each zone subtree as protocol data.
- A change to Inertia or a client-owned route tree requires a protocol reason.
