# 0031. Each registry carries its own fallback

- Status: Accepted
- Date: 2026-07-22

## Context

[[0020]] resolves a primitive or a block by kind from a registry, which raises the question
of what happens when a kind has no entry. The two tiers had answered it differently: the
primitive tier had a standalone `FallbackDisplay` component that a block imported and used
when a lookup missed, while the block dispatcher (`BacklitNode`) inlined its own
`console.warn` and returned nothing. Two mechanisms for one concern, neither of them
something a host could replace.

An unmapped kind must never throw in the render path ([[0014]]) — a field kind a host added
([[0018]]) but forgot to register, or a node kind ahead of its block, should degrade
visibly, not crash.

## Decision

Every registry carries its own `fallback` entry, and resolution is uniform across tiers:

```
registry[key] ?? registry.fallback
```

The fallback warns once per kind and renders the tier's safe minimum — the primitive
fallback renders the value as plain text, the block fallback renders nothing. It is an
ordinary entry in the registry, not a standalone export, so it travels with the registry and
a host replaces it the same way it replaces any other primitive or block. The warning lives
in the fallback, not in the resolver, so the resolver is the same one line everywhere
(`FieldCell` for primitives, `BacklitNode` for blocks).

## Consequences

- Resolution reads identically at every call site; adding a tier means adding a registry with
  a `fallback`, not a new dispatch rule.
- The fallback is host-overridable like any entry — a host can make an unmapped kind render a
  placeholder of its choosing rather than the built-in default.
- Warning once per kind keeps a repeated unmapped kind from flooding the console while still
  surfacing the gap in development.
- The tiers are not perfectly symmetric on the provider-less path. The primitive fallback ships
  in `defaultRegistry` and so resolves without a provider; the block fallback ships only in
  `builtinBlocks`, because folding blocks into the context module would cycle
  context → blocks → context. Without a provider `BacklitNode` therefore renders nothing and
  does not warn — an accepted gap for a degenerate path with no caller today.
- An unmapped kind is a visible, non-throwing fallback, never a structural error; structural
  invalidity is the producer's throw ([[0029]]), not the renderer's.
