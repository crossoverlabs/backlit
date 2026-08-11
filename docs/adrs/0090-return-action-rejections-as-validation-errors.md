# 0090. Return action rejections as validation errors

- Status: Accepted; terminology updated by the glossary
- Date: 2026-08-03

## Context

An action can reject input because schema validation fails or because current server state does not permit the operation. A form needs structured errors. Tools and agents need the same action meaning without HTTP-specific rules.

## Decision

Use one validation-error type for schema and handler rejections:

```ts
type ActionError = { path?: string; message: string };
```

A path uses the submitted control name, such as `email`, `shipTo.postcode`, or `lines.0.qty`. An error without a path applies to the complete submission.

A handler rejects with `ctx.fail()`. It accepts a submission message or a map from paths to messages. It also accepts a free action error code, with `E_ACTION_FAILED` as the default. Schema rejection uses `E_ACTION_VALIDATION_FAILED`.

`attempt()` returns an `ActionResult` with success or rejection data. `execute()` throws for callers that use exceptions. Unexpected exceptions remain faults and continue to throw.

The default web adapter uses HTTP 422 for action rejections. A host can map a more specific status from the action error code.

The recommended route is `POST /:resource/actions/:action`.

## Consequences

- Schema and handler rejections use one error structure.
- Forms, tools, and agents receive the same code and messages.
- The SDK flattens Standard Schema paths once.
- `ctx.fail()` paths are not type-checked against the action schema.
- Action error codes remain open strings.
- Success response instructions and post-submit form behavior remain open.
