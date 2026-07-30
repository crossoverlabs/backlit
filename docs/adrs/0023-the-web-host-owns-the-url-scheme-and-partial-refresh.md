# 0023. The web host owns the URL scheme and partial refresh

- Status: Accepted; second request shape added by [[0081]] (2026-07-30)
- Date: 2026-07-21

## Context

The protocol is routing-free ([[0004]]): a zone carries identity and state, not a URL.
Something must still turn that identity into an address a browser can hold and a request can
target, and into the two kinds of reload a zoned page needs — the whole view, or one zone.

That work is the web host's, not the protocol's. A different host — mobile, MCP — would
address and refresh zones its own way, or not at all.

## Decision

The web host maps a zone's identity ([[0021]]) to a URL namespace and to a refresh request.
Root-zone state lives bare at the root of the query string; every other zone's state is
namespaced under its id. The URL is the canonical, shareable description of the whole page —
every zone's filters, sort and page — and its keys are zone identities, so the URL survives
tree restructuring.

There are two request shapes, chosen by what changed. When root state changes, the host
requests the whole view and the producer runs it whole. When one zone's state changes, the
host requests just that zone and the producer evaluates only its callback. The partial
request is marked by a header rather than a distinct URL, so the address stays equal to the
page's canonical state.

A zone may declare that it consumes the root zone's state. Consuming widens the zone's
refresh key with the root state, so a change to a root filter reloads the consuming zones
and leaves the rest untouched. Global filters are the root zone's filters that widgets
consume; no filter is ever placed across a zone boundary.

## Consequences

- The address is derived from identity, never stored in the protocol, so [[0004]] holds at
  the transport layer too.
- The URL is the single source of truth for page state; a partial refresh is a transport
  concern kept out of it.
- The producer must be able to evaluate one zone's callback in isolation, skipping the
  others, to serve a partial request.
- Whether a change triggers a whole-view or a single-zone request is derivable from which
  part of the URL changed.
- The action and mutation return path is left open, and may reopen the header-versus-subpath
  choice for the partial signal.

## Amendment (2026-07-30)

"The URL is the single source of truth for page state" holds for the state this record was written
about — filters, sort and pagination — and does not extend to a form's draft. A half-typed tax ID, a
shipping address and an array of basket lines are too long for a query string, private enough that
every proxy between the browser and the server would log them, and meaningless to share.

[[0081]] adds a second request shape rather than changing this one. A zone that accepts data carries
its declared paths in a request body and is a POST; a zone whose state is in the query string keeps
the header-on-the-same-address scheme above and stays a GET. Which shape a partial takes is a property
of the zone, not a mode of the host, so nothing here needs a flag.

The last consequence anticipated this — "may reopen the header-versus-subpath choice" — and the answer
is neither. The address is unchanged; only the method and the body differ, because a GET with a body is
not a thing.
