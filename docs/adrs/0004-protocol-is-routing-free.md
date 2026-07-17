# 0004. The protocol is routing-free

- Status: Accepted
- Date: 2026-07-17

## Context

A relationship should usually be clickable, which suggested a `link` display hint. But a
link needs a destination, and nothing in the protocol could produce one — there is no URL,
route or page anywhere in it.

That absence is correct rather than an oversight. The protocol targets web renderers,
mobile renderers, MCP viewers and plain JSON consumers. A URL is meaningless to an MCP
tool, and a protocol that knew about React Router or Next.js would stop being portable.

## Decision

The protocol never expresses URLs, routes or pages. It hands the host the two things a
destination is built from — `target.resource` and `target.linkIdentifier` — and the host
constructs the destination using its own conventions.

This obliges the protocol to always carry enough identity for a host to address a record.
That is what `linkIdentifier` exists for; it is not decoration.

## Consequences

- Hosts own routing entirely, and two renderers can address the same record differently.
- No `link` display hint on relationships, and none should be added.
- Any future node that wants navigation must carry identity, not a destination.
