# 0046. Use one Backlit context

- Status: Accepted
- Date: 2026-07-23

## Context

The renderer needs primitive and block registries. Fetching needs a transport client and TanStack Query. Separate Backlit contexts made the API unclear.

## Decision

Use one required Backlit context for the client and both registries. `useBacklit` throws when no provider exists. It does not use a reduced default context.

`BacklitProvider` supplies this context without a query cache. `BacklitApp` creates the client, adds the app-wide TanStack Query cache, and renders `BacklitProvider`.

Blocks use the registries but do not use the client. Zones use the client and cache.

## Consequences

- Backlit has one context, provider, hook, and missing-provider error.
- App users mount `BacklitApp`.
- Tests can mount `BacklitProvider` with a test client and no query cache.
- The render layer does not require a cache.
