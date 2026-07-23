# 0045. A block renders; the zone owns the fetch

- Status: Accepted
- Date: 2026-07-23

## Context

The renderer resolves blocks from a registry ([[0020]]), and a block is authored as overridable
parts ([[0030]]). A block is generic: `TableBlock` renders any table node and cannot know which
resource or endpoint produced it. Filtering, sorting and pagination change the data a view shows,
that state lives in the URL, and the backend reads it ([[0023]]). The open question was whether a
data block fetches its own rows in response, or whether something above it does.

Idiomatic React is no help by analogy at first glance — the modern default is to colocate fetching
where a component knows its data need, deduped by a cache, not to pass data top-down. But a generic
renderer has no data need to colocate. The tell is the ecosystem's own generic data components —
headless tables and grids — which take their rows as props and never fetch. Backlit blocks are that
class. And Backlit's own model already names the fetch unit: the zone is the unit of refresh
([[0021]]), a view is a producer run per request ([[0033]]), and a filter's state is host-owned,
apart from its rendering ([[0028]]).

## Decision

A block is a pure function of its node. It never fetches and never holds the client. The unit that
fetches is the zone: it reads the URL state, runs the request, and hands the produced node to its
blocks, which render it. A control inside a zone records intent by writing the URL; the zone reacts
to the change and refetches. The initial load and a filter-refresh are one path — the zone
re-produces itself for the current URL.

The one exception is a remote reference lookup — an autocomplete or ref picker that needs options
matching what the user types. It orchestrates its own debounced fetch, but through a fetcher
injected and scoped to the node's target, never the raw client and never a hardcoded endpoint. The
control owns the interaction; the framework owns the fetcher — the shape every headless combobox
converges on.

## Consequences

- A block is trivially exercised: a node in, UI out — no client, no cache, no async in a block test
  or story.
- One fetch backs a zone, so a filter bar, a table and a count reflect one query rather than racing
  separate ones.
- The client and the cache stay off the block-facing surface; a block cannot reach a backend even
  by accident.
- The reference-lookup seam is the sole place a control triggers a fetch, and even there the fetcher
  is injected, so the block stays ignorant of endpoints. Its shape is deferred until the first such
  primitive is built.
