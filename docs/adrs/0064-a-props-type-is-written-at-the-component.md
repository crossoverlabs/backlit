# 0064. A props type is written at the component, and a protocol type is not narrowed

- Status: Accepted; zone-refresh clause superseded by the amendment below (2026-07-28)
- Date: 2026-07-28

## Context

[[0062]] settled that an alias is justified by what it says, not by what it saves, and set the
test: if inlining the definition loses nothing a reader needed, the name was packaging. That
record was written against the SDK's slot vocabulary. Applying the same test to `@backlit/ui`
turned up a second population of aliases it condemns, arrived at by a different route.

The renderer's `types.ts` carried a props type per component — `TableBlockProps`,
`SectionBlockProps`, `WidgetGroupBlockProps`, `StatBlockProps`, `ZoneBlockProps`,
`SparklineProps`, `FieldCellProps`, `BacklitProviderProps`, `BacklitNavigationProps`. Each was
one line of content behind a name and an import. Every one of them failed [[0062]]'s test:
`TableBlockProps` says nothing `{ node: TableNode }` does not, and it says it one file away
from the component whose signature is the only place it is read.

These were not written as abstractions. They accumulated from a convention — types live in
`types.ts` — applied without asking whether the type was worth having at all. The convention
answers _where a type goes_; it was being read as _every shape gets a type_.

A related habit produced `ZoneIdentity`, `Pick<ZoneNode, 'resource' | 'view' | 'id'>`: a
narrower view of a protocol type, introduced so a refresh caller would not have to hold a
whole node. The narrowing was defensible on paper and still wrong in practice — every caller
already had a `ZoneNode`, so the alias bought a hypothetical caller at the cost of a real
reader, and a second name for a thing the protocol had already named.

## Decision

**A component's props are written at the component.** The parameter is annotated inline with
an object literal; there is no named props type and no import for one. This holds whether the
component is exported from the package or internal to a file.

**A protocol type is used as it is, not narrowed.** When a function needs part of a node, it
takes the node. A `Pick` or `Omit` over a contract type is not introduced to describe what a
function reads — the contract named the shape once, and the renderer does not name it again.

`types.ts` keeps the types that survive [[0062]] on their own merits: the registries, the
context value, the client contract, and the vocabulary the renderer genuinely adds
(`FieldPrimitiveComponent`, `BlockComponent`, `BlockNode`). What it no longer holds is a mirror of
every component signature in the package.

## Consequences

- A component's whole interface reads in one place. `function ZoneBlock({ node }: { node:
ZoneNode })` answers what it takes without a jump, which is the same saving [[0062]] bought
  at the SDK's call sites.
- The prior convention is narrowed, not withdrawn: types still live in `types.ts` when they are
  types worth naming. "Component files declare no types" was the wrong generalisation of it —
  an inline annotation is not a declaration, and pushing it into `types.ts` was the packaging
  [[0062]] names.
- Nine aliases and their imports are gone from `@backlit/ui`. Nothing outside the package
  consumed them, so no host breaks; a host that wants to name a component's props writes its
  own type over the component, which was always available and never needed our name.
- `ZoneIdentity` is deleted and `zoneKey`/`useZoneRefresh` take `ZoneNode`. A host refreshing a
  zone passes the node it is already rendering. If a caller ever genuinely holds only an
  address, that is the point to reconsider — on evidence, not in advance. (Superseded the same
  day; see the amendment below.)
- A block's props type and its node type are now the same fact stated once. Adding a block
  means importing its node from `@backlit/contract` and annotating the parameter; there is no
  second edit in `types.ts`.

## What this does not say

Not every small type is packaging. `BacklitClientConfig` is a named type with one member and
stays, because it is a public argument a host constructs and passes — it is read where it is
written down, not one file from its only use. The rule bites where a name exists solely to
stand in for a signature that would have been shorter written out.

Nor does this reach the contract. `@backlit/contract` names node shapes deliberately and they
are the vocabulary everything else spends; this record governs the renderer's own types, which
sit above them.

## Amendment (2026-07-28)

The evidence this record asked for arrived immediately. The playground's refresh control sits in
the shell header, outside the zone it refreshes, and its own comment already said what that
implies: "it names the zone by identity rather than holding its node, which is what a control
outside the boundary has to do." Taking a `ZoneNode` made that call impossible to type, and
`@backlit/ui` passing its checks in isolation hid it until the workspace was built together.

`zoneKey` and `useZoneRefresh` now take the three parts positionally —
`refresh(resource, view, id)`. This keeps both halves of the decision rather than trading one for
the other: no `Pick` narrows the contract type, and no alias names the triple, so nothing was
reintroduced. What changes is only that a caller which cannot hold a node is no longer required
to.

The rule stands, and so does its reasoning. What this shows is the failure mode of the rule
applied to a *parameter* rather than a props type: a function's parameter is a claim about what
its callers have, and the contract type is the right answer only when every caller holds one.
