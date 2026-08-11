# 0103. Run middleware before resolvers

- Status: Accepted; defines request interception from [[0100]] and [[0102]]
- Date: 2026-08-06

## Context

Authentication, authorization, tenant selection, locale selection, and host state must run before resolvers. They need transport input, but resolvers must remain transport-independent.

## Decision

Register middleware on the app and run it in registration order before a resolver.

Middleware receives the shared context and `HttpRequest`. It can:

- add a typed value to context;
- return a response from the common vocabulary;
- pass control to the next middleware or resolver.

Interpret request data only in middleware. Convert headers, subdomains, and cookies to context values there.

Middleware can reject or redirect. It does not render protocol nodes. It redirects to a view when the user needs a page.

Configure pipelines for each transport. Resolvers remain shared and do not know which pipeline ran.

Use lifecycle events for observation and audit. Observers cannot change a response.

## Consequences

- Authorization gates are middleware.
- Registration order defines middleware order.
- The module that adds a context property also declares its type.
- Host middleware such as CORS and sessions runs before the Backlit adapter.
- Public-view declarations, outbound response transformation, and lifecycle events remain open.
