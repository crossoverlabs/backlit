# 0074. Install one extension unit on each side

- Status: Accepted; field role extension amended by [[0119]]
- Date: 2026-07-29

## Context

The SDK and renderer have extension points for kinds, builders, remappers, and registries. An extension needs one install unit instead of several unrelated setup steps.

## Decision

An extension has one server entry and one client entry:

```ts
defineApp({ extensions: [calendar], areas: { … } })
<BacklitApp extensions={[calendar]} … />
```

The server entry is a function that performs its setup and returns identity data:

```ts
export type BacklitExtension = () => ManifestExtension;
```

It can augment factory and protocol registries, add macros, and register field roles or
remappers. Direct `macro` calls remain type-checked against the factory interface
augmentation.

The client entry is declarative:

```ts
export type BacklitClientExtension = {
  name: string;
  version?: string;
  primitives?: FieldPrimitiveRegistry;
  blocks?: BlockRegistry;
  icons?: IconRegistry;
};
```

Merge order is built-ins, extensions in listed order, and app overrides. The last value wins. Report name or registration collisions, but do not reject them.

Each app owns an `ExtensionManager`. It runs the same function once for that app. A second app can run it again.

Install extensions in the `App` constructor before lazy resource modules load. Export third-party block builders as named functions. Do not add a shared block factory.

## Consequences

- An extension kind works in normal block, widget, zone, registry, and remapper types.
- An extension field role installs its server remappers and client primitives through
  the same two entries.
- Server and client entries stay separate.
- Users install each entry once.
- The manifest lists installed extensions for [[0076]].
- Built-in kind lists remain small.

## Open points

- Action and filter route integration waits for those request APIs.
- Published extension dependency rules are documented but not enforced.
