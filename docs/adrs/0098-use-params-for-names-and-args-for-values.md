# 0098. Use params for names and args for values

- Status: Accepted; renames the value part of [[0094]]
- Date: 2026-08-05

## Context

[[0094]] used `params` for both declared names and invocation values. This made protocol properties unclear.

## Decision

`params` means only the named, ordered declaration on a view or action:

```ts
view("detail", { params: ["id"] }, resolver);
```

`args` means the invocation values for those parameters. Nodes and addresses use `args`. Contexts use ordered `ctx.args`.

`paramValues` remains the typed map from declared parameter names to argument values.

A relation link target uses `argsKeys`. These are record keys that provide argument values in declared parameter order.

## Consequences

- [[0094]] behavior does not change.
- All protocol consumers must rename value properties together.
- `E_MISSING_PARAMS` keeps its name because it identifies missing declared parameters.
