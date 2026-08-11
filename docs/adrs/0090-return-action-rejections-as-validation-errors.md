# 0090. Return action rejections as validation errors

- Status: Accepted; terminology updated by the glossary; response structure amended by [[0100]] on 2026-08-11
- Date: 2026-08-03

## Context

An action can reject input because schema validation fails or because current server
state does not permit the operation. A form needs structured errors. Tools and agents
need the same response data.

## Decision

Use one validation-error type for schema and handler rejections:

```ts
type ValidationError = { path?: string; message: string }
```

A path uses the submitted control name, such as `email`, `shipTo.postcode`, or `lines.0.qty`. An error without a path applies to the complete submission.

A handler rejects with `ctx.fail()`. It accepts a submission message or a map from
paths to messages. It also accepts an application error code, with `E_ACTION_FAILED`
as the default. Schema rejection uses `E_ACTION_VALIDATION_FAILED`.

Both methods return `ValidActionResponse` after a successful run. `attempt()` converts
expected action errors to `ErrorResponse`. `execute()` throws those errors for callers
that use exceptions. Unexpected exceptions remain faults and continue to throw.

Schema rejection uses error status `422`. A handler rejection uses `422` by default and
can use another valid HTTP error status. The application-specific error code remains
separate from the status.

The recommended route is `POST /:resource/actions/:action`.

## Consequences

- Schema and handler rejections use one error structure.
- Forms, tools, and agents receive the same error response.
- The SDK flattens Standard Schema paths once.
- `ctx.fail()` paths are not type-checked against the action schema.
- Action error codes remain open strings.
- Success response instructions and post-submit form behavior remain open.
