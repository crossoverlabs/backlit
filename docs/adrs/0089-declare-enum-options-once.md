# 0089. Declare enum options once

- Status: Accepted; applies the binding principle from [[0083]] to option values
- Date: 2026-08-03

## Context

An enum field and its action schema need the same option values. Standard Schema cannot provide options to the renderer because it has no runtime introspection.

## Decision

The enum field builder stores its options in its type. It returns literal tuples from `getOptionValues()` and `getOptionLabels()`:

```ts
status: z.enum(customers.get("status").getOptionValues());
```

`fields.enum()` uses a `const` type parameter so the tuple retains literal types.

Use `resource.get(name)` to retrieve one exact field builder. It applies the same name check and `E_UNKNOWN_FIELD` error as `pick`.

Derive option values from the field into the schema. Do not generate forms from schemas.

## Consequences

- One option declaration controls validation, selects, and displays.
- A widened option annotation loses literal types and fails at the validator call.
- Node production copies option arrays so consumers cannot mutate builder state.
- Other field facts can use the same derivation pattern later.
