# 0104. Add retain and discard instructions to responses

- Status: Accepted; extends [[0100]] and [[0101]]
- Date: 2026-08-06

## Context

Authentication needs values that a response stores and a later request returns. Examples include session credentials, OAuth state, PKCE verifiers, and return addresses. The renderer must not manage these secret values.

## Decision

Any response can include these user-agent storage instructions:

- `retain({ name: value }, { ttl? })`
- `discard(...names)`

Values are opaque strings. Resolvers create the instructions but do not access the transport request.

The web adapter maps them to secure cookie or session operations. The renderer does not receive retained values. Web storage uses `httpOnly`, `Secure`, and `SameSite=Lax`.

Add `session()` to `HttpRequest`. It provides host-implemented read and write operations. The host can use signed cookies or its existing server session store.

Login retains a session credential. Logout discards it. OAuth start retains flow state. OAuth completion validates and discards flow state to prevent replay.

Native HTTP clients must use a persistent cookie store. MCP bearer-token flows do not use this mechanism. A transport without client storage reports a defect if it receives a retain instruction.

## Consequences

- Renderers contain no credential storage code.
- Hosts select the storage implementation.
- One mechanism supports sessions and short-lived flow state.
- Path-scoped storage and native OAuth transfer between browser and app remain open.
- The glossary must define final public names before authentication work starts.
