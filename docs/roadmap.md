# Ten-week launch roadmap

This document defines the work for the first public release. ADRs record decisions.
The migration checklist records decisions that are not implemented.

Last update: 2026-08-11, after ADR 0109.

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
ADRs 0107–0109 define the missing-address responses, the transport-failure banner,
and the kernel: the app methods, the middleware pipeline, and `HttpRequest` are
implemented and tested.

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

| Scope                             | Start | Aug 6 | Aug 11 | Week 4 target |
| --------------------------------- | ----- | ----- | ------ | ------------- |
| Current user on context           | 15    | 45    | 70     | 90            |
| Host state on context             | 15    | 20    | 40     | 80            |
| Lifecycle events                  | 15    | 15    | 15     | 70            |
| Authorization rejection           | 5     | 45    | 80     | 90            |
| Conditional authorization content | 5     | 40    | 40     | 75            |
| Package publishing structure      | 10    | 15    | 15     | 85            |
| Input primitives                  | 75    | 75    | 75     | 100           |
| Missing-view error response       | 60    | 80    | 95     | 100           |
| `@backlit/adonisjs`               | 20    | 45    | 55     | 80            |

### Current user

One context stores the user. Middleware reads the request. The host-provided storage
API provides persistent values. Its semantics need a separate decision. The
implementation must prove the accepted design in an AdonisJS request.

### Host state and lifecycle events

The context can store host state. Per-zone scope and refresh rules are not decided.

The lifecycle event list and listener API are also not decided. Audit and observability
documentation depend on these decisions.

### Authorization

A guard middleware rejects a whole request. A handler rejects an operation that depends
on loaded record data.

Conditional node production removes navigation entries, blocks, and fields before the
response is created. The cache must vary by permission set when permissions affect the
manifest or a zone.

### Input primitives

The web renderer has text, enum, and ref inputs. Other field kinds use
`FallbackInput`, which logs a warning and displays no control. All supported field kinds
need input controls.

### Missing-view error response

The current client uses `null` for a missing view. The new protocol must use an error
response with status `404`. An HTTP host sends the same status.

### AdonisJS host

The adapter must implement six request accessors, response mapping, four route mounts,
and the conformance tests. One complete AdonisJS request must test the request context,
middleware, storage, authorization, and response mapping.

## Week 5: review and release-scope decision

### Filters

Test if filters can use the current zone design. If they cannot, release sorting and
pagination first. Defer filters instead of adding the full zone update during weeks
6–9.

### Authentication and RBAC packages

Decide if `@backlit/auth` and `@backlit/rbac` are in the release scope. If either package
is added, remove work of equal size from the release scope.

## Weeks 6–9: product features

| Scope                                          | Start | Aug 6 | Week 9 target |
| ---------------------------------------------- | ----- | ----- | ------------- |
| Filters, sorting, and pagination               | 25    | 25    | 90            |
| Actions with params                            | 30    | 30    | 90            |
| UI states and defect reporting                 | 25    | 35    | 90            |
| Documentation, starter, and integration guides | 15    | 15    | 85            |

### Filters, sorting, and pagination

These features share request state and refresh behavior. Open decisions include the
protocol structure, controls, and offset or cursor pagination.

### Actions with params

The design must define where actions are declared and how row data supplies action
args. Destructive actions also need confirmation behavior.

Bulk actions are not in the first release.

### UI states and defect reporting

The renderer needs loading, empty, and degraded states. It also needs an error boundary.
One defect reporter must support the SDK and renderer.

### Documentation

Documentation is release work. It includes a starter project and integration guides.
The RBAC guide will show middleware that sets a Bouncer-backed gate on the context.

## Week 10: release

Publish the packages, publish the starter, and announce the release.

## Work rules

Write the required ADRs before implementation starts. Make one reviewable decision at
a time. Keep independent implementation work ready when a design decision is not
complete.

## HTTP response mapping

An HTTP host converts each protocol response to an HTTP response.

| Protocol response                     | HTTP result                     |
| ------------------------------------- | ------------------------------- |
| Success response                      | Its `2xx` status                |
| Redirect response                     | Its redirect status             |
| Refresh response                      | Its `2xx` status                |
| Error response                        | Its `4xx` or `5xx` status       |
| Unexpected exception                  | Host-defined `500` response     |

Open protocol work:

- download response
- file upload request structure

The host owns cookie policy, sessions, CORS, compression, TLS, rate limiting, and
conditional HTTP requests.

## Decisions required after ADR 0109

- Storage API semantics
- Host state scope and zone refresh behavior
- Lifecycle event names, data, and listener API
- Loading, empty, and degraded state rules
- One defect reporting API
- Filter, sort, and pagination declarations
- Action placement and destructive-action confirmation
- Package peer dependencies and extension dependency rules
- Download response structure
- Authentication and RBAC package designs, if included in the release scope
