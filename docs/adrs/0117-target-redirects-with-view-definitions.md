# 0117. Target redirects with view definitions

- Status: Accepted; amends redirect target authoring in [[0092]]
- Date: 2026-08-13

## Context

`RequestContext.redirectTo` replaces `RequestContext.redirect`, which accepted a resource name, a view name, and an optional
argument array. TypeScript could not check that the target view existed. It also
could not check the argument count against the target view parameters.

A view definition contains its resource name, view name, and parameter tuple.
Other SDK APIs, such as `linkTo`, use this definition to keep target data
type-safe.

## Decision

Pass the target view definition to `RequestContext.redirectTo`.

```ts
ctx.redirectTo(orderList);
ctx.redirectTo(orderDetail, [42]);
```

A view without parameters does not accept an argument array. A view with
parameters requires one argument for each parameter in declaration order. Each
argument is a string or a number.

Do not accept a thunk. A redirect is made during a request, after the resource
modules are initialized. The handler can read the view definition at that time.

Middleware runs before the target resource is loaded. It does not have access to
the resource views. Accept a target object as an overload for middleware.

```ts
ctx.redirectTo({ resource: "customers", view: "list" });
ctx.redirectTo({ resource: "customers", view: "detail" }, [42]);
```

This overload cannot check the target or its argument count.

Keep the redirect protocol data unchanged. The response builder reads the
resource name and view name from the definition. It converts number arguments to
strings.

## Consequences

- TypeScript checks the redirect target and its argument count.
- A view rename updates all references through the TypeScript symbol.
- Middleware can redirect before the target resource is loaded.
- The middleware overload does not check its target or argument count.
- Redirect response data and host behavior do not change.
