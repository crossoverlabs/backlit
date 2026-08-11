# 0106. Apply authorization at three levels

- Status: Accepted; uses [[0100]], [[0103]], and [[0105]]; error response terms updated on 2026-08-11
- Date: 2026-08-06

## Context

Authorization affects complete requests, produced nodes, and queried records. One mechanism cannot enforce all three cases correctly. Client-side hiding is not authorization because restricted data has already reached the client.

## Decision

Apply authorization at three levels.

### 1. Request rejection

Middleware rejects complete views, zones, actions, and lookups with an error response.
It uses status `401` when authentication is required and status `403` when access is
forbidden. A zone uses the same gate as its view. A handler can also reject an
operation after it loads current record state.

### 2. Produced content

Use pre-production hooks and `skip()` to omit navigation entries, blocks, and fields. Use transformations to redact values that remain present. Client reveal conditions are not authorization.

Output that depends on permissions must use permission-aware caching and invalidation.

### 3. Data queries

Backlit does not filter rows. Resolvers use `context.user` and the host data layer to query only permitted records.

Permission keys default to a derived resource and producer name, such as `users.list`. A definition can set a stable explicit key, such as `users.read`. Unknown runtime keys report a defect. Renaming a producer with a derived key creates a new permission key.

Use declarative gates for reads. Check permitted writes in action handlers. Keep the action schema complete and equal for all callers. A hidden optional field can still occur in a crafted request, so the handler must enforce its write permission. Split the action when a complete separate boundary is required.

The core provides response, middleware, hook, skip, and transform mechanisms. An authorization extension adds `ctx.gate`, permission rules, storage, and authoring macros.

## Consequences

- `@backlit/rbac` needs storage, resolving middleware, authoring macros, and a permission UI.
- Hosts can connect their own policy engine through compatible middleware.
- The extension must define initial access to the permission UI and cleanup of removed keys.
- Gate method details, storage schema, and typed permission keys remain open.
