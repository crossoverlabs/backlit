# 0024. The web client owns navigation and caching on TanStack, not Inertia

- Status: Accepted
- Date: 2026-07-21

## Context

The web client renders a routing-free tree ([[0004]], [[0020]]) that the server composes per
request, with zones ([[0021]]) as independently refreshable units addressed through the
host's URL scheme ([[0023]]). The client needs navigation, history and a cache that can
refresh a zone without refetching the page. The question was whether to buy that from
Inertia, build it on client-driven TanStack routing, or own the protocol and use TanStack
for what it is genuinely good at.

## Decision

The web client owns the wire protocol rather than adopting Inertia. Backlit's protocol is
the product — it carries fields, coercion, zones and filter state that Inertia's envelope
has no place for — and Inertia's central feature, resolving a page component per response,
is dead weight when every response resolves to one generic renderer ([[0020]]). Wrapping our
protocol in Inertia's would subordinate the thing we most need to own.

Pure client-driven TanStack routing is also rejected: with the server composing routes and
data, owning the frontend route tree would mean rebuilding the server-to-client bridge by
hand while using little of what TanStack offers.

The foundation is the two TanStack primitives used for their strengths. TanStack Query is
the cache and refresh engine, with each zone mapped to a query keyed by view, zone id and
that zone's state; a zone refresh is a query invalidation, and a zone's cached subtree is
opaque data the cache never reconciles. TanStack Router is a URL-and-search-state engine on
a single catch-all route that renders the Backlit renderer — its typed search params,
navigation and history, not its route tree. There is one router; Query is a cache and never
a second router.

## Consequences

- The URL stays the single source of truth ([[0023]]); navigation writes it and query keys
  derive from it, so refresh flows one way.
- A zone maps to a query, so independent refresh, deduplication and background revalidation
  come from the cache rather than bespoke code.
- Variable page shape is not a caching problem, because a zone's data is an opaque subtree
  keyed by identity, not a reconciled view.
- The client is a renderer over the protocol; adopting Inertia or a client-owned route tree
  is a settled no, not to be reopened without a protocol-level reason.
