# 0086. Submit a field group as one object

- Status: Accepted; resolves an ambiguity between [[0068]] and [[0080]]
- Date: 2026-08-03

## Context

A field group produces one nested object for display. A form needs one consistent rule for the data that it submits.

## Decision

A field-group value is an object at the group key in display and submission data.

For example, a group named `address` submits:

```ts
{
  address: {
    (line1, city);
  }
}
```

The action schema must accept an object at `address`. Authors who need flat keys must declare separate fields instead of a group.

The compile-time name check verifies only the group key. It does not verify child keys in the action input. A child mismatch causes a submission-time validation error.

The input-role group remapper reads the group from its own key.

## Consequences

- One group rule applies in all uses.
- `form-group` remains separate. It defines nested submission data for any fields, including schema-only fields.
- Actions can need to flatten a group before writing to a flat data source.
- A future deeper type check can cover group children if it becomes practical.
