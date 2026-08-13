# 0092. Return one action success response

- Status: Accepted; closes the open success-response point in [[0090]]; SDK return type restricted on 2026-08-11; redirect target authoring amended by [[0117]]; refresh authoring amended by [[0118]]
- Date: 2026-08-03

## Context

A successful action can navigate, refresh content, or only show a notification. A record action can also need a refresh so that the page does not show old data.

## Decision

An action handler returns one response object. The SDK `ValidActionResponse` type
defines the permitted protocol response kinds. `ctx.redirect()` creates a redirect
response. `ctx.refresh()` creates a refresh response. `ctx.notify()` creates a
successful response and can be added to either instruction response.

```ts
return ctx
  .redirect("customers", "show", customer.id)
  .notify("Customer created");
return ctx.refresh("basket").notify({ text: "Recalculated.", tone: "success" });
return ctx.notify("Draft saved.");
```

A handler cannot request redirect and refresh together because it returns one response.

A handler can return `void`, a `ValidActionResponse`, or an SDK response builder. `void`
means that the action succeeded with status `200`. No other return value is valid.

`Respondable<Response>` represents a builder that creates a protocol response through
`TO_RESPONSE`. `ResponseBuilder`, `RedirectResponseBuilder`, and
`RefreshResponseBuilder` implement it.

Both `execute()` and `attempt()` return `ValidActionResponse`. They convert a response
builder, pass through a protocol response, and convert `void` to a success response.
`execute()` throws action errors. `attempt()` converts expected action errors to error
responses.

`BacklitProvider` owns the notification queue so a notification remains after client navigation.

An in-app redirect identifies a resource, view, and optional record argument. A refresh identifies a zone name, or the complete page when no zone is given.

The host must provide `navigate`. It converts Backlit identity to a host address.

## Consequences

- The response list does not become a general client command language.
- The design system provides a toast component with semantic tone.
- Forms need TanStack Query context for refresh responses.
- Redirect target names are not checked against registered views.
- TypeScript rejects arbitrary handler return values.
- Rejection notifications and file downloads remain open.
