# 0018. Field kinds are an augmentable registry

- Status: Accepted
- Date: 2026-07-21

## Context

Kinds are kept few ([[0001]]) and discriminated by `kind` ([[0007]]), but `Field` was a
hand-written `type` union — closed at its declaration. The extensions thesis needs a host
to add a field kind end to end, and a `type` union cannot be reopened: only an `interface`
merges across module boundaries.

## Decision

`Field` is derived from a `Fields` interface registry, keyed by each kind's discriminant:

```ts
export interface Fields {
  text: TextField
  number: NumberField
  // …
}
export type Field = Fields[keyof Fields]
```

A host adds a kind by merging into `Fields`, and nothing else changes shape:

```ts
declare module '@backlit/contract' {
  interface Fields {
    image: ImageField
  }
}
```

Each member must be a `FieldBase & { kind: '<key>' }` whose `kind` literal equals its key.

## Consequences

- `Field` is the indexed access `Fields[keyof Fields]`, resolved lazily against the merged
  interface rather than frozen at declaration. So an augmentation flows into `Field`,
  `Field['kind']`, `Extract<Field, { kind }>` and the SDK's `Remapper` mapped type
  automatically, everywhere `Field` is referenced. A hand-written union could not do this.
- The built-in set stays curated ([[0001]]). Augmentation opens the union to hosts; it does
  not widen what the framework ships or blesses.
- The type is the cheapest of four obligations. A host kind is only whole with a wire
  encoding ([[0015]]), a coercion ([[0016]], [[0019]]) and a renderer primitive ([[0020]]).
- Adding a kind to the built-in `Fields` still breaks the default remapper at compile time
  ([[0016]]); a host-added kind is caught at runtime instead ([[0019]]), because the SDK
  cannot compile against a union it has never seen.
