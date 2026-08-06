# 0101. The host adapter is a codec, and `HttpRequest` is its whole contract

- Status: Accepted; extends [[0039]] to the request side
- Date: 2026-08-06

## Context

[[0039]] settled that Backlit ships route-shaped methods, not an HTTP server, and
[[0023]] left the URL scheme to the web host. What neither record says is what those
methods receive. Every framework Backlit will mount inside — AdonisJS first, Hono and
anything community-built after — already parses bodies, cookies, headers and query
strings with machinery of its own. Backlit parsing any of it again would be duplicate
work at best and a disagreement at worst.

Two boundary shapes were examined and rejected. Handing interpreted values across
per extension — each extension shipping a recipe per host — multiplies into a
hosts × extensions matrix, and an extension is dead on a host its author never met.
Standardising on the fetch `Request` collapses the matrix but makes every host build
one, re-serialising what it already parsed, and forces callers that have no HTTP
request — an MCP tool over STDIO, an agent, a test — to fabricate one.

## Decision

**A host adapter is a codec: two mappings, and nothing else.** Inward, it constructs
an `HttpRequest` and a context from what the framework already parsed, and hands them
to the app's boundary methods — `renderView`, `renderZone`, `handleAction`,
`handleLookup`. Outward, it maps each member of the answer vocabulary ([[0100]]) to
its transport: statuses, a `Location` header, a `Set-Cookie`. A host adapter that
does anything more is doing the core's job.

**`HttpRequest` is a narrow interface of lazy accessors.** `query()`, `headers()`,
`cookies()`, `json()`, `formdata()` — thunks over the host's own parsers. Nothing is
parsed until something asks, nothing is parsed twice, and nothing is fabricated: a
transport with no HTTP request constructs no `HttpRequest`, and its pipeline reads
none. The interface is Backlit's; every implementation is a host's.

**The core never sees the transport.** The boundary methods take Backlit-shaped
arguments — resource, name, args, payload — and return answers from the vocabulary.
Request interpretation is confined to the middleware pipeline (recorded separately);
no resolver receives an `HttpRequest`, which is what keeps every resolver callable
from a transport that never had one.

**The verb is fixed per request kind by the protocol; the path is the host's.** Both
ends of the wire are Backlit's — the renderer issues the request, the adapter receives
it — so the verb is a protocol constant the renderer can rely on: view and zone
renders are GETs, actions and lookups are POSTs. Where those routes mount, and what
the paths look like, stays the host's under [[0023]].

**Extensions code against this contract, never against a host.** An extension reads
the `HttpRequest` interface and speaks the answer vocabulary, so the matrix collapses
to hosts + extensions: a community adapter that implements the accessors, the mounts
and the two mappings gets every extension for free, including the ones written after
it.

## Consequences

- A new host costs five accessors, four mounts and two mappings. That is the whole
  port, and it is the price that makes community hosts plausible.
- MCP splits cleanly by transport: Streamable HTTP arrives as real HTTP and gets a
  real `HttpRequest` built from it — one bearer-token middleware can serve the
  renderer and MCP alike — while STDIO constructs none and authenticates from its
  environment.
- No package in the SDK imports a framework. The dependency arrow points one way:
  `@backlit/adonisjs` depends on the core, never the reverse — which the publishing
  discipline work inherits as a constraint.
- The adapter surface is small enough to be conformance-tested: one suite, run
  against every adapter, asserting both mappings.

## What this does not settle

**Whether a render can carry a payload.** Form partial re-rendering wants current
values sent with a render. Whether that is a payload on the zone render or a request
shape of the form protocol's own is undesigned; until it lands, renders are
payloadless and the GET above holds.

**Each adapter's path conventions.** The mounts shown in any adapter's docs are that
adapter's, per [[0023]]; the protocol names kinds, not paths.
