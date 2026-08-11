# 0078. Do not bundle contract declarations

- Status: Accepted
- Date: 2026-07-29

## Context

Extensions augment contract interfaces such as `Fields` and `Blocks`. Bundled declaration files copied these interfaces into another module. Declaration merging then changed the original interface but not the copy.

## Decision

A package that uses augmentable contract types must not bundle `@backlit/contract` into its declarations.

`@backlit/contract` is a peer dependency of `@backlit/ui` and a dependency of `@backlit/sdk`. The renderer build also lists it in `neverBundle`. Generated declarations must import contract types:

```ts
import { Block, Field, Manifest, ViewNode, ZoneNode } from "@backlit/contract";
```

Apply this rule to the SDK, renderer, and extensions that export augmented kinds.

## Consequences

- Server and client extension types use the same contract interfaces.
- Dependency placement affects declaration identity, not only package installation.
- A copied declaration cannot receive module augmentation.
- A consumer compile test should verify this rule in the future.
