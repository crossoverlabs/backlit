# 0103. A middleware is a resolver that usually declines to answer

- Status: Accepted; the intercept half of the lifecycle seam ([[0100]] gave it words, [[0102]] gave it a target)
- Date: 2026-08-06

## Context

A family of scenarios has to stand between the codec ([[0101]]) and a resolver:
authenticate the request, refuse what the user may not reach, scope to a tenant or a
locale, attach host state. Every one of them reads the transport, and none of that
reading belongs in a resolver — resolvers stay callable from transports that never
had an HTTP request, which is the boundary [[0101]] draws.

Narrower seams were considered first: an attach hook that could only set values, and
a gate that could only refuse, as separate mechanisms. The scenario survey collapsed
them — every request-path scenario needs exactly one of three powers: attach a value,
refuse with the vocabulary, or observe. Observation was already the lifecycle events'
job. The two powers that remain share one natural shape, because [[0100]] gave
refusal a language and [[0102]] gave attachment one target.

## Decision

**A middleware is a resolver that usually declines to answer.** It is registered on
the app and runs in registration order, before any resolver. It receives what every
resolver receives — the context — plus the one thing a resolver never does: the
`HttpRequest`. It has three moves: attach a value to the context (declared by
augmentation, [[0102]]), answer from the vocabulary ([[0100]]), or pass. An auth
middleware attaches `user` or answers a redirect to the login view; an authorization
middleware answers forbidden; an i18n middleware attaches `locale` and always passes.

**Request interpretation lives here and nowhere else.** The pipeline is where
transport becomes context: headers become a user, a subdomain becomes a tenant, a
cookie becomes a locale. Past the pipeline, everything is Backlit-shaped, and a
resolver that wants a request-derived fact reads the context value a middleware
attached — never the request.

**Middleware guard; they do not render.** A middleware that must put a screen in
front of someone answers a redirect to a view that renders it. The auth guard proves
the split: it redirects to `auth/login`; it could not draw a login form if it wanted
to, and that is by design.

**Pipelines are per transport; resolvers are shared.** The HTTP pipeline and each MCP
pipeline are assembled separately on the app, and the same middleware serves any
transport that can feed its accessors — one bearer-token guard works for the renderer
and for MCP over Streamable HTTP, because both arrive as real HTTP ([[0101]]). An
STDIO pipeline constructs no `HttpRequest` and authenticates from its environment.
Resolvers never know which pipeline ran.

**Observation is not middleware's job.** Audit and observability listen on the
lifecycle events and cannot change the answer. Intercept and observe stay two
mechanisms on purpose — building one and bending it into the other was the trap
named when this climb was planned.

## Consequences

- The gate is a middleware. RBAC is an extension shipping one, and the recipe wiring
  it to a host's own policy engine (bouncer, for the first host) is a page of docs,
  not a package.
- An extension orders its own internals — its callback handler ahead of its guard —
  because registration order is the only order there is.
- Every attachment is typed at its source: the middleware that sets a property is
  the module that declares it ([[0102]]), so nothing downstream casts.
- Rate limiting, CORS, sessions and everything else on the host's side of [[0101]]
  never enters this pipeline; the host's own middleware ran before the codec.

## What this does not settle

**What a guard consults to know a view is public.** The login view must be reachable
by the unauthenticated; that is a declaration on the primitive, recorded with the
auth extension's shape, not a string match in every guard.

**Rewriting an answer on the way out.** A middleware answers or passes; whether what
returns through `next` may be transformed is parked until an extension actually
needs it — no launch scenario does.

**The events seam.** The observe half of the lifecycle — which events exist, and
where a listener installs — is its own anticipated record.
