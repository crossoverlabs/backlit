# 0203. Give the request context an HTTP object with a cookie jar

- Status: Accepted
- Date: 2026-10-01

## Context

Authentication must keep the signed-in state between requests. Each auth guard keeps
this state in a cookie. Email and password auth writes its own cookie. External auth,
such as WorkOS or Better Auth, writes the cookie of that library. A guard must also
write a cookie during a usual request, because sliding expiry and token refresh can
occur on any request kind.

A guard is written one time and must work on all hosts. It cannot know how Hono or
AdonisJS writes a cookie.

Today the kernel gives the `HttpRequest` to middleware as a separate argument.
Resolvers do not get it. `HttpRequest` can read cookies, but nothing can write them.

## Decision

### `ctx.http`

The request context has an `http` property. Its value is the `HttpRequest` that the
host adapter builds. The value is in a neutral form, and it does not contain framework
objects.

```ts
ctx.http.query()
ctx.http.headers()
ctx.http.json()
ctx.http.formdata()
ctx.http.cookies // CookieJar
```

`ctx.http` exists only when the request came through HTTP. Middleware and resolvers
use `if (ctx.http)` to find the transport. A later decision can add `ctx.cli` for
CLI and STDIO MCP requests. One request never has both properties.

There is no access to the raw host context.

Middleware gets the HTTP data from the context. The middleware signature becomes
`(ctx, next)`.

### Cookie jar

The jar has three methods:

```ts
interface CookieJar {
  get(name: string): Promise<string | undefined>
  set(name: string, value: string, options?: CookieOptions): Promise<void>
  delete(name: string, options?: CookieOptions): void
}

interface CookieOptions {
  maxAge?: number
  expires?: Date
  path?: string
  domain?: string
  httpOnly?: boolean
  secure?: boolean
  sameSite?: 'strict' | 'lax' | 'none'
}
```

- The host adapter supplies the jar. Each method calls the host framework directly.
- `get` returns the value from the request only. A `set` or a `delete` in the same
  request does not change what `get` returns.
- `get` and `set` are async. Some hosts sign and verify a cookie asynchronously. For
  example, Hono uses WebCrypto. `delete` is sync, because a delete writes an empty
  cookie and needs no signature.
- The host decides if a cookie is signed, encrypted, or plain. The jar has no variants.
- The host framework adds the writes to the response that it sends. This includes
  redirects, error responses, and responses from a middleware that stops the request.
- When an unexpected exception occurs, the host makes its own `500` response. The host
  decides what occurs to the writes.

The jar replaces the `cookies()` accessor of `HttpRequest`. It is the only way to read
and write cookies.

## Consequences

- An auth guard reads and writes its cookie through `ctx.http.cookies` and works on all
  hosts.
- Each host adapter supplies the jar. The SDK has only the `CookieJar` and
  `CookieOptions` types.
- The adapter configuration decides signing and encryption. For example, the Hono
  adapter needs a secret to sign cookies.
- Resolvers can read the query string and the cookies. For example, a sign-in view can
  read an error code from the query string.
- Middleware that uses the current `(ctx, request, next)` signature must change.
- A guard that reads the host's own auth state, such as the AdonisJS `auth.user`, cannot
  get it from the context. That guard reads the host's cookie through the jar, or the
  host adapter supplies the guard.
