# 0100. Use one response vocabulary

- Status: Accepted; response structure defined on 2026-08-11
- Date: 2026-08-06

## Context

Views, zones, actions, lookups, and middleware need a common way to return expected
application states. Exceptions must remain for faults.

## Decision

The protocol defines seven response kinds:

- view;
- zone;
- lookup;
- success;
- redirect;
- refresh;
- error.

The protocol does not define which producer can return each response kind. The SDK
defines and checks those limits in producer return types.

Every response contains `kind`. Success, redirect, refresh, and error responses also
contain `status` and can contain notifications.

```ts
type Response =
  | ViewNode
  | ZoneNode
  | LookupNode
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
  errors?: ValidationError[]
}
```

`HttpSuccessStatusCode` includes valid HTTP `2xx` status codes that permit a response
body. It excludes `204` and `205`.
`HttpRedirectStatusCode` includes `301`, `302`, `303`, `307`, and `308`.
`HttpErrorStatusCode` includes all valid HTTP `4xx` and `5xx` status codes.

A success response reports that an operation completed.

A redirect has one target. A view target contains a Backlit address. A URL target
contains an external URL. These target structures are part of one redirect response
type.

A refresh response names the zones to refresh. An absent or empty `zones` list refreshes
the complete view.

An error response uses `code` for the application-specific meaning. Its optional
`errors` list contains user or field messages.

Not found, forbidden, and unauthenticated are status values. They are not separate
response types.

`notifications` is the shared protocol property. `Notification` is valid on all
response kinds.

Expected responses are values, not exceptions. Unexpected faults continue to throw.
An application can return an explicit `5xx` error response when the error is expected.

If a zone request names a zone that composition does not find, the SDK returns an
`ErrorResponse` with status `404` and code `E_ZONE_NOT_FOUND`. It does not return
`undefined` and does not throw an exception.

An HTTP host uses a response status when the response contains one. A non-HTTP host
reads the same status as a standard response category.

## Consequences

- The contract defines response kinds and their protocol data.
- The SDK defines valid response sets for views, zones, actions, and lookups.
- A new error status does not require a new response type.
- In-app and external redirects use one response type.
- Responses do not contain storage operations or storage values.
- The `ok` property is not required because `kind` and `status` give the response state.
- Non-HTTP hosts must understand HTTP status meanings.
- Download responses remain open.
