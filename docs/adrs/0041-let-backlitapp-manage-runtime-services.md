# 0041. Let BacklitApp manage runtime services

- Status: Accepted; router ownership changed by [[0044]] (2026-07-23); shell composition withdrawn by [[0066]] (2026-07-28)
- Date: 2026-07-23

## Context

The web client uses TanStack Query and a router ([[0024]]). The design needed ownership rules for these services and for the app shell.

## Decision

The original decision gave `BacklitApp` ownership of TanStack Router and TanStack Query. A user composed the shell with JSX and inserted Backlit navigation and view components.

## Consequences

- Backlit managed runtime services.
- Users controlled shell layout with JSX and CSS.
- The router was not part of the public API.

## Amendment (2026-07-23)

[[0044]] gives router ownership to the host. The host configures routes and mounts the router. `BacklitApp` continues to manage TanStack Query, transport, and registries.

A page outside the Backlit protocol is a normal host route.

## Amendment (2026-07-28)

[[0066]] withdraws user composition of the shell. Backlit now provides the common shell from manifest data. The shell does not accept region properties.

`BacklitApp` continues to manage TanStack Query, transport, and registries.
