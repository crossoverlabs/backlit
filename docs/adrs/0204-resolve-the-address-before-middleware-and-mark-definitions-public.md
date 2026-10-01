# 0204. Resolve the address before middleware and mark definitions public

- Status: Accepted; uses [[0203]]
- Date: 2026-10-01

## Context

An auth middleware must know if a request can continue without a signed-in user. A
sign-in view and its action must work without a user. All other addresses must not.

Today the kernel runs middleware before it finds the resource and the definition. So
middleware does not know which definition the request addresses. Also, middleware can
only return a redirect or an error response.

An extension can also serve an address that no definition of the app resolves. For
example, an extension can answer a request for its own page. The middleware of that
extension must then be able to answer the request completely.

## Decision

### Public definitions

A view, an action, and a lookup are private by default. The author marks a definition
public with a chain method:

```ts
auth.view('sign_in').public().use(...)
auth.action('sign_in', schema).public().use(...)
auth.lookup('countries').public().use(...)
```

A zone uses the flag of its view.

### Address resolution before middleware

The kernel runs these steps for each request:

1. Create the context.
2. Load the resource, find the definition, and check the args arity.
3. Set `ctx.isMounted` and `ctx.isPublic`. When the address is mounted, fill
   `ctx.paramValues`.
4. Run the middleware.
5. Run the final handler. For a mounted address, it runs the resolver. For an address
   that is not mounted, it returns the not-found error response of [[0107]].

An address is mounted when all of these are true:

- The resource is registered.
- The definition exists on the resource.
- The args arity matches the declared params.
- The definition has a resolver.

`ctx.isPublic` is `true` only when the address is mounted and the definition is
public. An address that is not mounted is not public. So a middleware gives the same
response to an address that does not exist and to a private address. A caller cannot
find out which addresses exist.

### Middleware responses

A middleware can return every response that a resolver for the request kind can
return. This includes success and refresh responses. A middleware that returns a
response does not call `next`, and the resolver does not run.

When a middleware calls `next`, the resolver response is the response. A middleware
cannot replace it after `next`.

The middleware type permits the responses of all request kinds. The middleware reads
`ctx.kind` to return a response that is correct for the request.

## Consequences

- An auth middleware reads `ctx.isPublic` to decide if a request needs a user.
- A middleware can serve an address that is not mounted.
- The kernel loads the resource module before the middleware runs. A rejected request
  also loads the module. The module loads one time for each app.
- `ctx.paramValues` is available to middleware for a mounted address.
- The type system does not prevent a middleware from returning a response that is not
  correct for the request kind.
- A later decision can add top-level builders, so that a middleware can make view and
  lookup content without a builder from a definition.
