# 0005. Define relation targets in the field

- Status: Accepted; ADR 0097 replaces the first inline target structure
- Date: 2026-07-17

## Context

A renderer needs display and identity data for a related record. A global resource
registry would require every renderer to resolve resource data and would force all refs
to use the same display field.

## Decision

Define the target data in each relation field. The first structure was:

```ts
target: {
  (resource, displayKey, linkIdentifier);
}
```

A ref could also define selection keys for a picker. ADR 0097 later moved relation uses
to role variants. ADR 0119 defines the role model.

## Consequences

- A relation node can be rendered without a resource registry.
- Refs to the same resource can use different display fields.
- The SDK resource API removes repeated authoring data.
- A target with more than one display field needs a later protocol addition.
