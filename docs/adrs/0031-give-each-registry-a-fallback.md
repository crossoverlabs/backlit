# 0031. Give each registry a fallback

- Status: Accepted
- Date: 2026-07-22

## Context

A registry lookup can fail when a kind has no entry. Primitive and block registries used different fallback mechanisms. Users could not replace both mechanisms in the same way.

An unknown kind must not throw during rendering ([[0014]]).

## Decision

Each registry has a `fallback` entry. All resolvers use:

```ts
registry[key] ?? registry.fallback;
```

The primitive fallback shows the value as plain text. The block fallback shows no content. Each fallback writes one warning for each unknown kind. A user can replace a fallback like any other registry entry.

## Consequences

- All registries use the same resolution rule.
- Users can replace each fallback.
- Repeated instances of one unknown kind produce one warning.
- Without a provider, the default primitive fallback works. The block fallback does not work because adding it to the context module would create an import cycle. `BacklitNode` shows no content in this case.
- An unknown kind does not throw. Invalid authoring structure still throws ([[0029]]).
