# 0023. Let the web host own URLs and partial refresh

- Status: Accepted; form request structure added by [[0081]] (2026-07-30); zone
  request and zone namespace changed by [[0208]] (2026-10-01)
- Date: 2026-07-21

## Context

The protocol does not define routes ([[0004]]). The web host must map zone names to browser addresses and refresh requests.

## Decision

The web host maps each zone name to a URL namespace and a refresh request. Root-zone state uses top-level query parameters. Each other zone uses its name as a query namespace.

The URL is the source of filter, sort, and page state. When root state changes, the host requests the complete view. When one zone changes, the host requests only that zone. A request header identifies a partial request. The URL remains the address of the complete page state.

A zone can consume root-zone state. A root-state change refreshes each zone that consumes that state. A filter control does not cross a zone boundary.

## Consequences

- The protocol does not include addresses.
- Partial refresh does not add state outside the URL.
- The producer must process one zone independently.
- The changed URL section determines the refresh scope.

## Amendment (2026-07-30)

Form values are not query state. They can be long, private, and unsuitable for a shared URL.

[[0081]] defines a second request structure. A zone that receives form values uses `POST` and a request body. Other partial requests use `GET` and the partial-request header. The URL does not change.
