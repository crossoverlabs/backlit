# 0018. Use an augmentable registry for field kinds

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-21

## Context

A fixed TypeScript union cannot accept a field kind from a host extension. Interfaces
can merge across module boundaries.

## Decision

Derive `Field` from a `Fields` interface:

```ts
export interface Fields {
  text: TextField;
  number: NumberField;
}

export type Field = Fields[keyof Fields];
```

A host adds a field kind through module augmentation. Each registry key must match the
member's `kind` value.

## Consequences

- An added kind becomes part of `Field` and related mapped types.
- The built-in kind list remains small.
- A complete extension also needs a builder, role support, server remappers, and frontend
  primitives.
- Extending a built-in role with the new kind makes its complete remapper and primitive
  maps require that kind.
- A missing runtime registration uses the role fallback rules from [[0119]].
