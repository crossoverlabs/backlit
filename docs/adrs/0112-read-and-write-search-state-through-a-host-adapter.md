# 0112. Read and write search state through a host adapter

- Status: Accepted; the client half of [[0110]]; router seams from [[0044]] and [[0065]];
  the adapter takes the surface since [[0169]]
- Date: 2026-08-13

## Context

The host owns the URL and the router ([[0023]], [[0044]]). Backlit's client
must read and write the search state without reading a URL — the same rule
the link and the navigate function already follow. Router libraries provide
reactive hooks for search state, and the adapter must let a host hand that
reactivity over instead of wiring events.

## Decision

`BacklitProvider` requires a `searchParams` adapter, the third router seam:

```ts
type SearchParamsAdapter = {
  useRead(): SearchParams
  write(next: SearchParams): void
}
```

- `useRead` is a React hook. It returns the current state and re-renders its
  caller on every change. The returned reference stays stable until the
  state changes. On TanStack Router this is one `useRouterState` call.
- `write` replaces the state whole. The caller computes the next full
  record, so the adapter never merges. The write must not reload the page.
- There is no default adapter. A default that writes through `history` would
  change the URL behind a router's back.

The refresh scope comes from query keys, not from refresh calls:

- The view query's key holds the root values. A root change refetches the
  view, and the current content stays up until the response arrives.
- Each zone query's key holds that zone's group. A group change refetches
  only that zone, and the previous content stays up while the fetch runs.
- The zone's seeded node is written to the cache once, on mount, under the
  values it was produced under. A refetched view brings a fresh node, and
  one guarded write replaces the zone's cached content with it.

`getView` and `getZone` accept the state and put it on the request URL with
`stringifySearchParams` ([[0111]]). The full state travels on every request
([[0110]]).

## Consequences

- A control write and the back button reach every reader through one path:
  adapter, router store, subscribed hooks, query keys.
- Filter controls hold no committed state. The text draft and the popup
  draft exist only while typing and while the popup is open.
- Every host must supply an adapter, including a host without a router.
- Tests supply an adapter over one in-memory record.
