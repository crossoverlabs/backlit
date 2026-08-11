# 0039. Provide app methods, not an HTTP server

- Status: Accepted
- Date: 2026-07-22

## Context

Teams must use Backlit with their existing servers and frameworks. The web host already owns URL and request rules ([[0023]]).

## Decision

Backlit does not provide an HTTP server. The app provides methods for its capabilities and recommends routes for them. A host connects these methods to its transport and framework.

The delivery adapter is a small layer over app methods ([[0034]]).

## Consequences

- Teams keep their server, middleware, and authentication.
- The same app methods can support different transports.
- Recommended routes are conventions, not protocol requirements.
- A transport adapter can be added after the app methods.
