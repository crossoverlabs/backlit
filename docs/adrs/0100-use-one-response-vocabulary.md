# 0100. Use one response vocabulary

- Status: Accepted; response structure defined on 2026-08-11; content nodes moved
  under success responses on 2026-08-11; status range and redirect header
  clarified on 2026-10-07; error message added on 2026-10-07;
  response for an unhandled failure defined on 2026-10-07; continued work and
  server-started messages excluded on 2026-10-07
- Date: 2026-08-06

## Context

Views, zones, actions, lookups, and middleware need a common way to return expected
application states. Exceptions must remain for faults.

## Decision

The protocol defines four response kinds:

- success;
- redirect;
- refresh;
- error.

The response `kind` says what happened. Content is not an outcome: a view, a zone,
or a lookup travels as a node under a success response, and `node.kind` says which
content came back. A success response without a node reports that an operation
completed. A refresh response is an instruction for the renderer.

The protocol does not define which producer can return each response kind. The SDK
defines and checks those limits in producer return types. A view request answers
with a success response that carries a `ViewNode`, a zone request a `ZoneNode`, a
lookup request a `LookupNode`.

Every response contains `kind` and `status`, and can contain notifications.

```ts
type Response =
  | SuccessResponse
  | RedirectResponse
  | RefreshResponse
  | ErrorResponse

type ResponseBase = {
  notifications?: Notification[]
}

type Notification = {
  tone?: Tone
  title?: string
  text: string
}

type ValidationError = {
  path?: string
  message: string
}

type SuccessResponse = ResponseBase & {
  kind: 'success'
  status: HttpSuccessStatusCode
  node?: ViewNode | ZoneNode | LookupNode
}

type RedirectResponse = ResponseBase & {
  kind: 'redirect'
  status: HttpRedirectStatusCode
  target: RedirectTarget
}

type RedirectTarget =
  { kind: 'view'; resource: string; view: string; args?: string[] } | { kind: 'url'; url: string }

type RefreshResponse = ResponseBase & {
  kind: 'refresh'
  status: HttpSuccessStatusCode
  zones?: string[]
}

type ErrorResponse = ResponseBase & {
  kind: 'error'
  status: HttpErrorStatusCode
  code: string
  message: string
  errors?: ValidationError[]
}
```

`HttpSuccessStatusCode` includes valid HTTP `2xx` status codes that permit a response
body. It excludes `204` and `205`.
`HttpRedirectStatusCode` includes `301`, `302`, `303`, `307`, and `308`.
`HttpErrorStatusCode` includes all valid HTTP `4xx` and `5xx` status codes.

The status sets cover the complete range that each response kind permits. The
protocol defines what a producer can send. The statuses that the SDK sends today do
not limit it. A status set that is wider than its current use is not a defect.

A redirect has one target. A view target contains a Backlit address. A URL target
contains an external URL. These target structures are part of one redirect response
type.

A redirect response has no `Location` header. A client makes protocol requests in
the background, with `fetch` in a browser or with a different HTTP client in a native
application. The redirect is data for the client, not an instruction for the browser.
A `Location` header would make `fetch` follow the redirect, and the client would not
receive the response. A view target is also a Backlit address, and only the host
router can convert it to a URL.

A refresh response names the zones to refresh. An absent or empty `zones` list refreshes
the complete view.

An error response uses `code` for the application-specific meaning. Its optional
`errors` list contains user or field messages.

A client identifies an error response by `kind` only. The `status`, `code`,
`message`, and `errors` properties describe the error, and a client does not use
them to decide if the response is an error.

An error response has a required `message`, the text of the error for a person. The
`code` is for a program and the `message` is for a person, so an error response has
the two.

The three text properties of an error response have different locations in a
renderer:

- `message`: a permanent location, where the renderer has one. It is not a toast
  message, because a toast message goes away.
- `errors`: the input field that `path` names, while that field is visible to the
  person.
- `notifications`: toast messages. This is the same for each response kind.

Not found, forbidden, and unauthenticated are status values. They are not separate
response types.

`notifications` is the shared protocol property. `Notification` is valid on all
response kinds.

Work that continues after the response has no response kind of its own. An action
that starts a job answers with a redirect response to a view that reports the
progress.

The vocabulary covers answers to requests only. A message that the server starts is
not a response. It needs realtime communication, which is a separate design.

Expected responses are values, not exceptions. Unexpected faults continue to throw.
An application can return an explicit `5xx` error response when the error is expected.

A server always answers with a protocol response. Application code still throws for
an unexpected fault, and the server converts an exception that the application did
not handle to an error response before it answers:

```json
{
  "kind": "error",
  "status": 500,
  "code": "E_INTERNAL_SERVER_ERROR",
  "message": "The server could not complete the request."
}
```

The `message` of this response does not contain details of the exception. The server
writes those to its log. The protocol does not say which part of the server does the
conversion. That is a decision for the SDK and the host adapters.

A reply that is not a protocol response is a failed request: a network failure, or a
body with no valid `kind`, such as a page from a proxy. No Backlit server answered,
so the protocol has no response for it, and the client reports the failure itself. A
client has two cases only: a protocol response, or no protocol response.

If a zone request names a zone that composition does not find, the SDK returns an
`ErrorResponse` with status `404` and code `E_ZONE_NOT_FOUND`. It does not return
`undefined` and does not throw an exception.

An HTTP host uses the response status. A non-HTTP host reads the same status as a
standard response category.

## Consequences

- The contract defines response kinds and their protocol data.
- The SDK defines valid response sets for views, zones, actions, and lookups.
- A host maps every response the same way: serialize the body, use its `status`. It
  does not branch on `kind`.
- Every response admits notifications, so middleware can attach one to a content
  response as well.
- A node stays a pure content tree. Response concerns do not leak into the embedded
  position of a zone.
- A renderer must treat a success response without the expected node as a protocol
  error.
- A new error status does not require a new response type.
- In-app and external redirects use one response type.
- Responses do not contain storage operations or storage values.
- The `ok` property is not required because `kind` and `status` give the response state.
- Non-HTTP hosts must understand HTTP status meanings.
- Download responses remain open.
