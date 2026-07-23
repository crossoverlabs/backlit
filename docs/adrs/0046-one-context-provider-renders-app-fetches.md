# 0046. One Backlit context; the provider renders, the app adds the cache

- Status: Accepted
- Date: 2026-07-23

## Context

The renderer resolves primitives and blocks from a registry context ([[0020]]). Fetching needs a
transport client and a cache. These began as three separate contexts — a client context, a registry
context, and react-query's — with several near-identically named providers and a registry context
that had a working no-provider default. Read together they looked like redundant, floating parts.

With a block pure and the zone owning the fetch ([[0045]]), the shape clarifies: the client is read
only by the zone through the data hooks, never by a block; and react-query is used only where a zone
fetches.

## Decision

There is one Backlit context: the client together with the primitive and block registries. It is
required — there is no degraded default. A consumer with no provider is an authoring error, so
`useBacklit` throws rather than render against a lesser context. Every consumer reads the same
shape; a block reads the registries and ignores the client, but it is never handed a reduced form.

The context is supplied by one provider, `BacklitProvider`, which carries no cache. The app layer,
`BacklitApp`, adds the app-wide react-query cache and builds the client from `baseUrl`, then renders
`BacklitProvider`. The two are distinct on purpose: because a block never fetches ([[0045]]), the
cache is a concern only of the fetching layer, so block rendering runs under `BacklitProvider` alone
and never pays for a cache it cannot use.

## Consequences

- One context, one provider, one hook, one missing-provider error. The client-specific context,
  provider, hook and error are gone.
- `BacklitProvider` and `createClient` are internal to the app wrapper, not host-facing: a host
  always mounts `BacklitApp`, which builds the client and supplies the provider. Standing a render
  tree up with `BacklitProvider` and a stub client, without react-query, is the path tests and
  stories take, not consumers.
- The provider and the app are not collapsible: folding the cache into `BacklitProvider` would
  burden every pure render with a cache it cannot use. The split is the render-versus-fetch boundary
  ([[0045]]), not incidental layering.
- The client sits in the shared context though only the zone reads it, which keeps one context shape
  rather than a second context for a single consumer.
