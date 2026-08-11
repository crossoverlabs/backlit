# 0107. Answer a missing address with an error response

- Status: Accepted
- Date: 2026-08-11

## Context

A request can name a resource, view, zone, action, or lookup that does not exist.
ADR 0100 states that not-found is a status value on an error response, not a separate
response type. It does not define the codes, and the current implementations do not
follow it: hosts answer with ad-hoc `{ error }` bodies, and the client maps HTTP `404`
to `null` and throws on every other status outside `2xx`.

The client's status rule also breaks redirects. A redirect response goes out with an
HTTP `3xx` status and no `Location` header, so `fetch` delivers it with `ok: false`
and the client throws before it reads the body.

## Decision

### Not-found codes

A missing address answers with an error response, status `404`. One code per address
segment that can miss:

- `E_RESOURCE_NOT_FOUND` — the resource name is not registered on the app.
- `E_VIEW_NOT_FOUND` — the resource has no view with that name, or the args tail
  does not match the declared params. An address with the wrong arity does not exist
  ([[0094]]), so both cases share one code.
- `E_ACTION_NOT_FOUND` — the same rule, for actions.
- `E_LOOKUP_NOT_FOUND` — the resource has no lookup with that name.
- `E_ZONE_NOT_FOUND` — unchanged from ADR 0100.

A request body the host cannot read answers with an error response, status `400`,
code `E_INVALID_BODY`.

### Client body rule

A JSON body with a valid `kind` is a protocol response. The client returns it as a
value, whatever the HTTP status. Every other result throws `E_REQUEST_FAILED`: a
network failure, a proxy's HTML page, a host crash without a body.

`getView`, `getZone`, and `getLookup` return a success response that contains the
node, or an error response. The `null` return for a missing view is removed.

### Handling per producer

A renderer handles an error response by the kind of request that produced it:

| Producer | Error response handling                                               |
| -------- | --------------------------------------------------------------------- |
| View     | Fallback state in the page's content area                              |
| Zone     | Fallback state inside that zone's own region, replacing its content    |
| Action   | Notifications on the response; `errors` go to the form fields          |
| Lookup   | Inline error inside the picker                                         |

An error response shows what it carries and nothing more: the renderer creates no
notification for it. The fallback states word themselves from the response status —
their wording belongs to the UI-states decision.

One known code is the exception: `E_ACTION_NOT_FOUND`. The host builds that response
in its address judgement, so no application code had a chance to attach a
notification — and an action has no region of its own to render a fallback in. For
this code the client creates the notification itself.

## Consequences

- The client reads responses by their body, not by the HTTP status class. Redirect
  responses with `3xx` statuses now reach the renderer.
- A `401` or `403` error response reaches the renderer as a value, so authorization
  rejection ([[0106]]) needs no client change.
- A generic `404` without a protocol body throws. It is a deployment fault, not an
  application state, and the not-found fallback does not apply.
- Hosts must emit these error responses. Their shapes become conformance fixtures
  for `@backlit/adonisjs`.
- Showing transport failures in the interface is ADR 0108's scope.
- Where the address judgement lives — today in each host's routes — is a separate
  decision.
