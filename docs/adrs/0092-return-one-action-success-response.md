# 0092. Return one action success response

- Status: Accepted; closes the open success-response point in [[0090]]
- Date: 2026-08-03

## Context

A successful action can navigate, refresh content, or only show a notification. A record action can also need a refresh so that the page does not show old data.

## Decision

An action handler returns one response object. `ctx.redirect()` returns `RedirectResponse`. `ctx.refresh()` returns `RefreshResponse`. `ctx.notify()` returns the base `ActionResponse` and can be added to either specific response.

```ts
return ctx
  .redirect("customers", "show", customer.id)
  .notify("Customer created.");
return ctx.refresh("basket").notify({ text: "Recalculated.", tone: "success" });
return ctx.notify("Draft saved.");
```

A handler cannot request redirect and refresh together because it returns one response.

Any other return value means only that the action succeeded. `execute()` returns that value without changes. `attempt()` interprets recognized action response objects.

`BacklitProvider` owns the notification queue so a notification remains after client navigation.

An in-app redirect identifies a resource, view, and optional record argument. A refresh identifies a zone name, or the complete page when no zone is given.

The host must provide `navigate`. It converts Backlit identity to a host address.

## Consequences

- The response list does not become a general client command language.
- The design system provides a toast component with semantic tone.
- Forms need TanStack Query context for refresh responses.
- Redirect target names are not checked against registered views.
- Rejection notifications and file downloads remain open.
