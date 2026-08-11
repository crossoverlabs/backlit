# 0104. Expose storage through the request context

- Status: Accepted; replaces the response instruction design on 2026-08-11
- Date: 2026-08-06

## Context

Authentication and other server features need persistent values. These values are not
protocol data. A renderer must not receive or manage them.

## Decision

The SDK exposes a storage API through the common request context. The host provides the
storage implementation.

Middleware and resolvers can use this API. Responses do not contain storage values or
storage instructions.

The storage API semantics are not part of this decision. A separate ADR must define
them before implementation.

## Consequences

- Storage is an SDK and host concern, not a protocol concern.
- Renderers do not know about storage.
- `HttpRequest` does not provide storage.
- Host adapters connect the SDK storage API to a storage implementation.
- Storage API implementation remains blocked until its separate design is accepted.
