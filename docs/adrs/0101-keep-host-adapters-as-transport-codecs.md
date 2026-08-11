# 0101. Keep host adapters as transport codecs

- Status: Accepted; extends [[0039]] to requests
- Date: 2026-08-06

## Context

Host frameworks already parse bodies, cookies, headers, and query strings. Backlit must not parse them again or require every host to create a Fetch `Request` object.

## Decision

A host adapter performs two mappings:

- It creates `HttpRequest` and Backlit context data from values that the framework parsed.
- It maps Backlit responses to transport responses.

It then calls app methods such as `renderView`, `renderZone`, `handleAction`, and `handleLookup`.

`HttpRequest` is a small interface with lazy accessors:

- `query()`
- `headers()`
- `cookies()`
- `json()`
- `formdata()`

A non-HTTP transport does not create `HttpRequest`.

Resolvers do not receive the transport request. Middleware interprets request data and adds Backlit context values.

Protocol request kinds define HTTP methods. Views and URL-state zones use `GET`. Form-projection zones, actions, and lookups use `POST`. The host defines route paths.

Extensions use `HttpRequest` and the common response vocabulary. They do not use framework APIs.

## Consequences

- A new host adapter implements request accessors, route mounts, and response mappings.
- HTTP MCP can use the same HTTP middleware. STDIO MCP uses environment-based context.
- Core SDK packages do not import host frameworks.
- Adapter conformance can use one shared test suite.
- Adapter path conventions remain host-specific.
