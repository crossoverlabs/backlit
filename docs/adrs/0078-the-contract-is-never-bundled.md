# 0078. The contract is never bundled into a package that ships it

- Status: Accepted
- Date: 2026-07-29

## Context

[[0018]] made the protocol's kinds augmentable, and [[0074]] built the unit that augments them. Both
records are about types: a host merges into `Fields` or `Blocks`, and every consumer of `Field` or
`Block` sees the wider union because those are indexed accesses resolved lazily against the merged
interface.

That reasoning is sound and it was silently false in the built artefacts.

`@backlit/contract` was a devDependency of `@backlit/ui` rather than a peer, so the bundler treated
it as private and inlined its declarations into the renderer's own. `dist/types.d.ts` carried a
*copy* of `interface Blocks`. An extension merging into `@backlit/contract` widened the real
interface, while `BlockRegistry` went on being computed from the frozen copy — so registering a
component for a kind the extension had just added did not compile, and no amount of correct
extension code could have fixed it.

Nothing caught this. The renderer's own tests pass against source, where the interface is real. The
first thing to import the built package from outside was the first extension.

## Decision

**A package whose types an extension augments never bundles the contract into its declarations.**
`@backlit/contract` is a `peerDependency` of `@backlit/ui` and a `dependency` of `@backlit/sdk`, and
is named in the renderer's `neverBundle` list as well, so the emitted `.d.ts` imports it rather than
restating it:

```ts
import { Block, Field, Manifest, ViewNode, ZoneNode } from '@backlit/contract'
```

**The rule is about identity, not about size.** Declaration merging joins declarations of the same
interface in the same module. A copy is a different module, so a copy cannot be merged into — which
means bundling a contract type is not an optimisation with a cost, it is a removal of the mechanism
[[0018]] rests on.

**It applies to every package on the augmentation path.** The SDK, the renderer, and any extension
that re-exports a kind. Anything that emits declarations referring to `Fields`, `Blocks`, `Widgets`
or the unions read out of them.

## Consequences

- **The augmentation path is proven end to end rather than argued.** The playground's server compiles
  a `calendar(...)` builder into a view's content, which requires `CalendarNode` to be in `Block`;
  its client registers `blocks.calendar`, which requires the same interface to be the one the
  renderer reads. Both compile against built packages.
- **A dependency's placement is load-bearing, not bookkeeping.** `devDependency` versus
  `peerDependency` decided whether extensions worked at all. That is worth knowing when the next
  package is added.
- **This is the type-level twin of the singleton rule [[0074]] already named.** Two copies of the SDK
  give two `fields` factories and the macro lands on the wrong one; two copies of the contract's
  declarations give two `Blocks` and the augmentation lands on the wrong one. Same failure, one at
  runtime and one at compile time, and both invisible until something outside the workspace imports
  the built package.
- **It is not checked by anything.** The failure is a compile error in a consumer, which is loud but
  arrives late — at whoever tries to write the next extension rather than at whoever changes the
  build.

## What this does not settle

**Whether the workspace should prove this itself.** The only reason it was found is that the calendar
lives outside the packages whose types it augments. A package that imports the built renderer and
registers a kind would catch a regression at build time instead of at the next extension author's
desk; nothing does that today, and the calendar does it only by accident of being real.
