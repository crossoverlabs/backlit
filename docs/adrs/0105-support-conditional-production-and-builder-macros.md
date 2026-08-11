# 0105. Support conditional production and builder macros

- Status: Accepted; extends [[0010]] and [[0018]]
- Date: 2026-08-06

## Context

Authorization and feature flags must omit fields, blocks, and navigation entries before protocol data reaches the client. Middleware can reject a complete request but cannot omit one produced item.

## Decision

Every builder provides `skip()`. A skipped builder produces nothing:

- A skipped field omits its key from produced data.
- A skipped block produces no node.
- A skipped navigation entry does not enter the manifest.

Run synchronous pre-production hooks with the request context. Evaluate them for each request. Middleware must load all data that a hook needs before the resolver runs.

Make field and block builders macroable. An extension macro can register a hook. For example, `hideUnless('email.view')` can call `skip()` when access is not permitted.

Skipping and transforming are separate operations at the same hook point. Skipping omits data. Transforming can redact a value that remains present.

The core does not define why a hook skips or transforms content.

## Consequences

- Authorization and feature flags can use extensions.
- Per-user hooks make produced output user-specific and affect caching.
- Production remains synchronous.
- Hook signatures and ordering details remain implementation work. Registration order is the default.
