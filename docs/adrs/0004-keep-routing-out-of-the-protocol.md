# 0004. Keep routing out of the protocol

- Status: Accepted
- Date: 2026-07-17

## Context

Backlit supports web, mobile, MCP, and JSON clients. A URL or framework route is not
portable between these clients.

## Decision

The protocol does not define URLs or routes. It contains resource and record identity.
The host converts that identity to a destination.

Later ADRs replace the first `linkIdentifier` design with target params and args.

## Consequences

- Each host owns its routing.
- Different renderers can address the same data differently.
- A node that supports navigation must include identity, not a URL.
