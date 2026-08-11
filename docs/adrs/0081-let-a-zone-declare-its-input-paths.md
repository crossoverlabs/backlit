# 0081. Let a zone declare its input paths

- Status: Accepted; amends [[0023]]
- Date: 2026-07-30

## Context

Form draft values must not go in a query string. A form zone needs a request body with only the values that its callback reads.

## Decision

A zone declares the field paths that it reads. The same list controls refresh triggers and request-body projection:

```ts
zone('totals', { needs: ['lines', 'shipTo.postcode'] }, async (ctx, draft) => { … })
```

Use paths, not only top-level keys. Paths can identify nested objects and repeater rows, such as `shipTo.postcode` and `lines.0.quantity`.

Do not call a zone while a required path has no value. This prevents dependent zones from receiving incomplete combinations.

A partial request with form data uses `POST` and a request body. A partial request that uses URL state continues to use `GET` and the partial-request header ([[0023]]).

The renderer selects trigger timing from the control type. Discrete controls refresh on change. Text controls refresh on blur.

## Consequences

- The callback receives only declared values.
- A zone cannot read undeclared draft data.
- The client can avoid requests for unchanged projections.
- Treat projection data as untrusted browser input.
- One field change causes one request for each affected zone.
- Projection caching, inbound remapping, and explicit produced paths remain open.
