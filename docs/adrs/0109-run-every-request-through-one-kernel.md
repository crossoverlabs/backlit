# 0109. Run every request through one kernel

- Status: Accepted; implements [[0101]] and [[0103]]; decides the address-check
  location that [[0107]] left open
- Date: 2026-08-11

## Context

ADR 0101 defines host adapters as transport codecs that call app methods. ADR 0103
defines middleware that runs before resolvers. Neither exists in code. Each host route
loads the resource, checks the address, and calls the definition itself. ADR 0107
left one decision open: where the address checks live.

Middleware must also see a request whose address does not exist. When the address
check runs first, an unauthenticated caller can read the difference between `401` and
`404` and list which addresses exist.

## Decision

### App methods

The app provides four request methods:

- `renderView(resource, view, args?, transport?)`
- `renderZone(resource, view, zone, args?, transport?)`
- `handleAction(resource, action, payload, args?, transport?)`
- `handleLookup(resource, lookup, searchQuery, transport?)`

Each method returns the response set the SDK defines for its producer ([[0100]]). A
host calls one method for each request and serializes the response with its status.

### Kernel

A `Kernel` class runs each request. The app owns registration and the manifest. The
kernel owns the request:

1. Create the `RequestContext` from the raw address parts.
2. Run the middleware pipeline.
3. Find the resource and the definition, and check the args arity. Return the
   [[0107]] error response when the address does not exist.
4. Run the resolver and return its response.

Steps 3 and 4 are the pipeline's final handler. A middleware response short-circuits
them.

### Middleware

Middleware registers on `defineApp` as lazy imports, the same as resources. The
kernel resolves the imports on the first request and keeps the registration order
([[0103]]).

One middleware receives the shared context, the `HttpRequest`, and `next`. It can add
typed context values, return a rejection or redirect through the context helpers, or
pass control on. It cannot return success or refresh responses. The pipeline uses
`@poppinss/middleware`.

Middleware runs before the address is resolved. A rejection does not show if the
address exists.

### HttpRequest

`HttpRequest` is a class with five lazy accessors: `query()`, `headers()`,
`cookies()`, `json()`, and `formdata()`. A host adapter creates it from values its
framework already parsed. Each accessor reads once. The class supports declaration
merging, the same as `RequestContext`. A non-HTTP caller does not create one.

### Context fill order

The kernel creates the context before a definition is known. Middleware reads
`ctx.args`. For an action, the kernel sets the parsed body on the context at
creation, so middleware can read the payload. The definition fills `paramValues`
from its declaration when the resolver runs. An action definition validates the
payload and replaces `ctx.data` with the schema's validated output before the
handler runs, so a handler always reads validated data.

### Lookup redirect

`ValidLookupResponse` gains `RedirectResponse`. A middleware redirect can reach every
producer, and a session can end while a picker is open. The picker follows the
redirect.

## Consequences

- Hosts lose the address checks and the not-found responses. A host cannot get the
  [[0107]] codes wrong.
- The conformance suite for `@backlit/adonisjs` tests transport mapping, not address
  rules.
- `E_INVALID_BODY` stays in the host. The framework parses the body.
- `E_ZONE_NOT_FOUND` stays in `resolveZone`. Only composition knows the zone names.
- Middleware observes requests for addresses that do not exist.
- A middleware module error appears on the first request, not at `defineApp`. The
  parity check ([[0076]]) has the same timing.
- The storage API ([[0104]]) and pre-production hooks ([[0105]]) remain separate
  work. A middleware that sets `ctx.user` proves the current-user scope.
- Per-transport pipelines remain open until a second transport exists.
