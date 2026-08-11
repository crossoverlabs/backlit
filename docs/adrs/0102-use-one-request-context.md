# 0102. Use one request context

- Status: Accepted; combines contexts created by [[0092]] and [[0094]]; API defined on 2026-08-11
- Date: 2026-08-06

## Context

View and action contexts repeated resource, name, arguments, and parameter values. Zones, lookups, middleware, users, and host state would increase this duplication.

## Decision

Use one context class for every request. Create it once and share it by reference.

The class is named `RequestContext`.

It contains resource, producer name, ordered arguments, and typed `paramValues`. A
`kind` discriminant identifies `view`, `zone`, `action`, or `lookup`. An action handler
receives only the context and reads validated data from `ctx.data`. This property exists
only for `kind: 'action'`. A lookup context also contains `searchQuery`.

All contexts provide response helpers. The SDK producer return types define which
protocol response kinds are valid ([[0100]]). The contract does not define these
limits. The context does not hide helper methods by producer kind.

The context class supports declaration merging. Middleware that adds `user`, `locale`, or host state must both set the runtime property and declare its type on this class.

The common context also exposes host-provided storage ([[0104]]). A separate decision
will define the storage API semantics.

## Consequences

- Separate view and action context classes are removed.
- Zone and lookup context classes are unnecessary.
- Middleware uses one context signature.
- Common response helpers move to the shared context.
- Storage is available through the shared context.
- State scope remains separate work.
