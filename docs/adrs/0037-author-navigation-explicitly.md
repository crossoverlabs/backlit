# 0037. Author navigation explicitly

- Status: Accepted; groups of entries added by [[0193]]
- Date: 2026-07-22

## Context

Deriving navigation from resources would load every resource at startup. Navigation references must also receive useful type checks.

## Decision

Define navigation explicitly in the app. Do not derive it from resources.

Each navigation entry names a registered resource, and TypeScript checks that resource name. TypeScript does not check the view name. The host reports a missing view when it processes the request.

Checking view names at compile time would require all lazy view identities in one shared type. This complexity is not required now.

## Consequences

- Navigation does not load resource modules.
- An invalid view name causes a request-time error.
- An invalid resource name causes a type error.
- The design can add view-name checks later without a protocol change.
