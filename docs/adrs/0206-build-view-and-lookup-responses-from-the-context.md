# 0206. Build view and lookup responses from the context

- Status: Accepted; completes [[0204]]
- Date: 2026-10-01

## Context

A middleware can return every response that a resolver can return ([[0204]]). For an
action, the context helpers already make every response: `ctx.notify`, `ctx.refresh`,
`ctx.redirectTo`, and `ctx.error`.

A view resolver and a lookup resolver do not make their success response. A view
definition gives its resolver a view builder and makes the response from the content
that the resolver returns. A lookup definition does the same with a lookup builder. A
middleware that serves an address that is not mounted has no definition. So it cannot
make a view or a lookup response.

All other responses come from the context. View and lookup responses must also come
from the context.

## Decision

### `ctx.view()`

`ctx.view()` returns a view builder for the current request. The builder uses
`ctx.name` as the view name. A middleware fills the builder and returns it:

```ts
return ctx.view().setTitle('Log in').setContent([form])
```

The builder is a response. The kernel resolves its content and makes the success
response.

For a zone request, the builder resolves only the zone that the request names. The
context holds this name in `ctx.zone`. When the content does not have that zone, the
response is the `E_ZONE_NOT_FOUND` error response, the same as for a definition.

`ctx.view()` is correct only for view and zone requests. For other request kinds, it
throws a branded error.

### `ctx.lookup()`

`ctx.lookup()` returns a lookup builder for the current request. A middleware fills the
builder and returns it:

```ts
return ctx.lookup().setFields(countries.pick('code', 'name')).withData(rows)
```

The builder is a response, and the kernel makes the success response from it.

`ctx.lookup()` is correct only for lookup requests. For other request kinds, it throws
a branded error.

### Async responses

A view builder resolves its content asynchronously. So the kernel waits for the
response of a middleware before it sends it.

## Consequences

- A middleware can serve a view, a zone, or a lookup at an address that is not mounted.
- A view resolver and a lookup resolver keep their current form. They still get a
  builder from the definition.
- The context has a new `ctx.zone` value for zone requests.
- A view builder from `ctx.view()` has no state atoms. A later decision can add them if
  a middleware needs filters or other URL state.
