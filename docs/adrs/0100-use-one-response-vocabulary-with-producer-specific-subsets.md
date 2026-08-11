# 0100. Use one response vocabulary with producer-specific subsets

- Status: Accepted; extends [[0090]] and [[0092]] beyond actions
- Date: 2026-08-06

## Context

Views, zones, actions, lookups, and middleware need a common way to return expected application states. Exceptions must remain for faults.

## Decision

All request producers use one response vocabulary:

- ordinary data or node response;
- in-app redirect;
- external redirect;
- refresh;
- error response with validation errors;
- not found;
- forbidden;
- unauthenticated.

Any response can include notifications. Expected responses are values, not exceptions. Faults continue to throw.

Each producer type defines the subset that it can return. A lookup can return an error response but cannot redirect. A view or zone can return not found, forbidden, unauthenticated, or redirect. An action can use all defined response types.

Response values do not define transport rules. A host adapter maps them. A default HTTP adapter can map not found to 404, forbidden to 403, unauthenticated to 401, error response to 422, redirect to 302, and ordinary data to 200.

An in-app redirect identifies a Backlit address. An external redirect contains a raw URL for destinations such as payment and OAuth pages.

## Consequences

- Views can return an explicit not-found response.
- Middleware can return the same responses before a resolver runs.
- Protocol names use glossary terms.
- Host policies such as rate limits can return error responses.
- Download responses, retained credentials, and final protocol encodings remain open.
