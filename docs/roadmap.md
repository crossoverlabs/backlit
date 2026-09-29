# Ten-week launch roadmap

This document defines the work for the first public release. ADRs record decisions.
The migration checklist records decisions that are not implemented.

Last update: 2026-08-14, after ADR 0120.

## Launch priority

Set on 2026-09-23. This order replaces the schedule below. Do the work in this order.
All other work starts after item 6.

1. **Login.** An author can put a sign-in flow in front of an app. This includes the
   current user on the context and the decision about `@backlit/auth`.
2. **File upload and download.** Upload includes the file transport and an upload
   input for the image field (ADR 0202). Download includes the download response and
   CSV export.
3. **Foundation APIs.** Storage, caching, sessions, external redirects, and the other
   request APIs that items 1 and 2 show to be necessary.
4. **Bulk selection and bulk actions.**
5. **Audit log machinery.** The lifecycle events and listener API that an audit log
   package uses.
6. **Cleanup.** Virk does a large cleanup of the codebase.

## Schedule

| Weeks | Work                                      |
| ----- | ----------------------------------------- |
| 1–4   | Request foundation                        |
| 5     | Review progress and confirm release scope |
| 6–9   | Product features                          |
| 10    | Release                                   |

The schedule is fixed. Scope can change.

Publishing, documentation, and a starter project are release requirements. The first
supported host is AdonisJS.

## Extension points and default implementations

The host can supply authentication, authorization, events, and logging. Backlit can
also provide optional first-party packages. Each default implementation must be
replaceable.

ADRs 0100–0106 define the response types, HTTP request interface, request context,
middleware, storage boundary, conditional node production, and authorization levels.
ADRs 0107–0112 define missing-address responses, the transport-failure banner, the
kernel, and shared URL search state. ADRs 0113–0116 define the executable reference
documentation. ADRs 0117–0120 refine redirects, refreshes, and the field system.

| Feature        | Extension point                            | Possible first-party package |
| -------------- | ------------------------------------------ | ---------------------------- |
| RBAC           | guard middleware, `skip()`, gate interface | `@backlit/rbac`              |
| Audit          | lifecycle events                           | AdonisJS event recipe        |
| Observability  | lifecycle events and logger interface      | host logger adapter          |
| Authentication | context user and storage                   | `@backlit/auth`              |

The release must support a current user on the context. A guard middleware reads the
request and sets the user. Week 5 decides if `@backlit/auth` and `@backlit/rbac` are in
the release scope.

## Release scope

The release must include:

- request response types and HTTP codec
- one request context
- middleware and storage
- conditional node production
- current user on the context
- all input primitives
- missing-view error responses
- authorization rejection and conditional content
- filters, sorting, and pagination
- actions on views and table rows
- loading, empty, degraded, and error states
- one defect reporting mechanism
- `@backlit/adonisjs`
- package publishing rules
- documentation and a starter project

The following work is not in the first release:

- modal and drawer views
- a strict protocol value type for every field kind
- bulk selection and bulk actions
- the zone update for `needs`, `produces`, and `reveal`
- Backlit as an OAuth authorization server
- native OAuth transfer between the system browser and the application

Package structure work is part of weeks 1–4. The AdonisJS package must confirm peer
dependencies and the single-SDK-instance rule.

## Progress scale

Each scope uses a value from 0 to 100:

- Below 50: the design is not complete.
- 50: the design works in one real case.
- Above 50: implementation is in progress.
- 100: the scope is complete.

## Weeks 1–4: request foundation

| Scope                             | Start | Aug 6 | Aug 11 | Aug 14 | Week 4 target |
| --------------------------------- | ----- | ----- | ------ | ------ | ------------- |
| Current user on context           | 15    | 45    | 70     | 70     | 90            |
| Host state on context             | 15    | 20    | 40     | 40     | 80            |
| Lifecycle events                  | 15    | 15    | 15     | 15     | 70            |
| Authorization rejection           | 5     | 45    | 80     | 80     | 90            |
| Conditional authorization content | 5     | 40    | 40     | 40     | 75            |
| Package publishing structure      | 10    | 15    | 15     | 15     | 85            |
| Input primitives                  | 75    | 75    | 75     | 100    | 100           |
| Missing-view error response       | 60    | 80    | 95     | 100    | 100           |
| `@backlit/adonisjs`               | 20    | 45    | 55     | 55     | 80            |

### Current user

The common request context will store the user. Middleware will read the request and set
that value. The host-provided storage API will provide persistent values after its
semantics have a separate decision. The implementation must prove the accepted design
in an AdonisJS request.

### Host state and lifecycle events

The context does not store host state yet. Per-zone scope and refresh rules are not
decided.

The lifecycle event list and listener API are also not decided. Audit and observability
documentation depend on these decisions.

### Authorization

A guard middleware will reject a whole request. A handler will reject an operation that
depends on loaded record data.

Conditional node production can remove navigation entries, blocks, and fields before
the response is created. The cache must vary by permission set when permissions affect
the manifest or a zone.

### Input primitives

The web renderer has input primitives for every built-in field kind. Display and input
primitives use the same role-and-kind registry. An extension can add a role and its
complete primitive map. `FallbackInput` remains for an extension kind that has no
registered input primitive. A missing component for another role uses the input
primitive as its fallback.

### Missing-view error response

The protocol uses an error response with status `404` for a missing view. The client
renders the response and an HTTP host sends the same status.

### AdonisJS host

The adapter must implement six request accessors, response mapping, four route mounts,
and the conformance tests. One complete AdonisJS request must test the request context,
middleware, storage, authorization, and response mapping.

## Week 5: review and release-scope decision

### Filters

Filters use the current zone design. Root filters and zone filters share one URL search
state. The SDK and UI support text, select, toggle, period, and date-range filters.
Sorting and pagination remain separate work.

### Authentication and RBAC packages

Decide if `@backlit/auth` and `@backlit/rbac` are in the release scope. If either package
is added, remove work of equal size from the release scope.

## Weeks 6–9: product features

| Scope                                          | Start | Aug 6 | Aug 14 | Week 9 target |
| ---------------------------------------------- | ----- | ----- | ------ | ------------- |
| Filters, sorting, and pagination               | 25    | 25    | 55     | 90            |
| Actions with params                            | 30    | 30    | 55     | 90            |
| UI states and defect reporting                 | 25    | 35    | 50     | 90            |
| Documentation, starter, and integration guides | 15    | 15    | 45     | 85            |

### Filters, sorting, and pagination

Filters are implemented with shared URL search state and root or zone refresh behavior.
Sorting and pagination must join this state. Their protocol declarations and offset or
cursor rules remain open.

### Actions with params

Views and actions declare typed parameters. Redirects and relation links use the same
parameter definitions. Action placement, row argument mapping, and destructive-action
confirmation remain open.

Bulk actions are not in the first release.

### UI states and defect reporting

The renderer has loading and empty states, missing-address pages, and a transport-failure
banner. Degraded states and an error boundary remain open. One defect reporter must
support the SDK and renderer.

### Documentation

Executable reference documentation now covers fields, blocks, views, filters, responses,
and requests. The starter project and integration guides remain. The RBAC guide will
show middleware that sets a Bouncer-backed gate on the context.

## Week 10: release

Publish the packages, publish the starter, and announce the release.

## Work rules

Write the required ADRs before implementation starts. Make one reviewable decision at
a time. Keep independent implementation work ready when a design decision is not
complete.

## HTTP response mapping

An HTTP host converts each protocol response to an HTTP response.

| Protocol response    | HTTP result                 |
| -------------------- | --------------------------- |
| Success response     | Its `2xx` status            |
| Redirect response    | Its redirect status         |
| Refresh response     | Its `2xx` status            |
| Error response       | Its `4xx` or `5xx` status   |
| Unexpected exception | Host-defined `500` response |

Open protocol work:

- download response
- file upload request structure

The host owns cookie policy, sessions, CORS, compression, TLS, rate limiting, and
conditional HTTP requests.

## Decisions required after ADR 0120

- Storage API semantics
- Host state scope and zone refresh behavior
- Lifecycle event names, data, and listener API
- Loading, empty, and degraded state rules
- One defect reporting API
- Sort and pagination declarations
- Action placement and destructive-action confirmation
- Package peer dependencies and extension dependency rules
- Download response structure
- Authentication and RBAC package designs, if included in the release scope

## Open proposal: model resource

Status: not decided. No ADR. Recorded 2026-09-23.

Some tables need no business logic. For these tables, an ORM package gives a
resource from a model with one call:

```ts
const user = defineModelResource(User, fieldOverrides, viewsConfig)
// user.resource, user.views, user.actions, user.lookups
```

- The call makes the views and actions that the views config selects: list, show,
  create, edit, and delete. A key set to `false` is not in the result type.
- The fields and the validators come from the model. This applies only inside
  `defineModelResource`. A hand-written resource does not get fields or schemas from
  a model.
- The package is specific to one ORM. The queries use that ORM from end to end.
  AdonisJS with Lucid is the first.
- To move to hand-written code, the author calls `use` on a generated view or action.
  `use` replaces the generated callback ([[0195]]). To change the atoms, the author
  sets the key to `false` and writes the definition.

Condition to continue: Drizzle, Prisma, and MikroORM must each supply runtime column
metadata (kind, null or not null, default, primary key, relations). If they do, Lucid
models get the same metadata.

| ORM      | Runtime column metadata                                                        |
| -------- | ------------------------------------------------------------------------------ |
| Drizzle  | Yes. Column objects from `getTableColumns` give the data type, `notNull`, `hasDefault`, and `isPrimaryKey`. |
| MikroORM | Yes, after discovery. `EntityMetadata.properties` gives the type, `nullable`, `primary`, and the relation kind. For `Date \| null`, the runtime type is `object`. |
| Prisma 7 | Not in the client. The `prisma-client` generator removed `Prisma.dmmf`. A custom Prisma generator gets the full DMMF and must write a metadata module. |
| Lucid    | Not yet. The column definitions do not give the type or null or not null. Virk can add it. |

Open items:

- The shape of the views config.
- The source of each field kind at runtime, for each ORM.
