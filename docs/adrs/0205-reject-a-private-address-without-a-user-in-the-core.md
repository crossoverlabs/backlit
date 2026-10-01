# 0205. Reject a private address without a user in the core

- Status: Accepted; uses [[0203]]; changes the reason in [[0204]]
- Date: 2026-10-01

## Context

Auth extensions differ in how they find the signed-in user. Email and password auth
reads its own cookie. External auth reads the cookie or the header of a library. But
all of them must protect the same addresses in the same way.

If each extension also protects addresses, each one can do it differently or forget
it. Resource protection must be in the core. An extension then only has to supply the
user.

## Decision

### The user on the context

The SDK declares an empty `AuthUser` interface. The app declares its user fields on it
with declaration merging. All auth extensions use this one type.

```ts
declare module '@backlit/sdk/types' {
  interface AuthUser {
    id: string
    email: string
  }
}
```

The context has `ctx.user?: AuthUser`. An auth middleware sets it.

### The final handler

The final handler of the kernel runs these checks in this order:

1. If the address is not mounted, return a `404` error response ([[0107]]).
2. If the address is private and `ctx.user` is not set, reject the request. The
   section "The rejection" gives the response.
3. Run the resolver.

A visitor who is not signed in can see a `404` for an address that is not mounted.
The addresses are names in the code, and the frontend bundle and the manifest already
show them. Data stays protected, because a resolver runs only after the check. This
replaces the reason in [[0204]]. An address that is not mounted is still not public.

A middleware runs before the final handler. So a middleware can serve an address that
is not mounted, for example a login page of an extension.

### `ctx.ensureIsLoggedIn()`

A middleware that returns a response does not reach the final handler. If it answers a
private address, it must do the same check itself. Not to do the check is a bug in that
middleware.

`ctx.ensureIsLoggedIn()` does this check. When the address is private and `ctx.user` is
not set, it throws the branded error `E_UNAUTHENTICATED`. The kernel converts this
error to the rejection. The final handler uses the same method.

### The rejection

The server decides the response, and the renderer has no auth rule:

- For a view, a zone, or an action request that came through HTTP, the kernel returns
  a redirect response to the view `{ resource: 'auth', view: 'login' }`. The renderer
  already follows redirect responses.
- For a lookup request, the kernel returns the `401` error response with the code
  `E_UNAUTHENTICATED`. A lookup runs inside a page that a user already opened, so this
  occurs only when the session ends while the user types. The picker shows its failure
  state.
- For a request without HTTP, such as an agent or a script, the kernel returns the
  `401` error response. A redirect to a login page has no meaning for these callers.

An auth extension must serve the address `auth/login`, or the app must mount it. If
neither occurs, the address gives a `404`.

## Consequences

- An auth extension only sets `ctx.user`. The core protects every private address.
- An app without an auth extension must set `ctx.user` in its own middleware, or every
  private address is rejected.
- The login page always has the address `auth/login`. The server owns this address, so
  a later decision can let an extension change it without a change in the renderer.
- An agent that calls over HTTP gets the redirect. Its tool runner can read a redirect to
  `auth/login` as "no user is signed in".
- When the session ends during a form, the redirect loses the form data. A later
  decision can open the login page in a modal and continue the work after login.
