# 0062. A type alias must earn its name

- Status: Accepted
- Date: 2026-07-28

## Context

The SDK's slot vocabulary grew into four names sitting on top of two interfaces. `Nodeable` and
`Resolveable` describe what a builder can do. Above them sat `Producible`, defined as
`Nodeable | Resolveable`, and above that `Composable`, defined as `Producible | ZoneBuilder`.

Each alias looked like a small saving where it was written. Read from a call site, they were not.
A widget group declared `group(widgets: Composable<Widget>[])`, and answering "what may I pass here?"
meant opening `Composable`, then `Producible`, then `Nodeable` and `Resolveable` — four files' worth
of hops to arrive at a three-member union that would have fit on one line. The indirection cost was
paid on every read; the saving was collected once, at the definition.

Two of the four also carried the cost of being named badly, which only surfaced because the chain hid
it. `-able` on `Nodeable` and `Resolveable` says what the thing itself does. `Producible` inherited
the suffix without inheriting the meaning: nothing produces a `Producible`; the type describes what a
slot wants. A name that is never read next to its definition is not checked against its definition.

## Decision

**A type alias is justified by what it says, not by what it saves.** An alias that names a real idea —
one a reader would otherwise have to reconstruct — is worth its indirection. An alias that only
shortens a union is not: inline the union.

Two forces decide it:

- **How far the reader has to travel.** An alias over aliases compounds. Two hops to reach a concrete
  shape is the practical ceiling; a chain that goes deeper is the signal to collapse it, not to add a
  level.
- **Whether the name is load-bearing.** If removing the alias and inlining its definition loses
  nothing a reader needed, the name was packaging.

Generic helpers from `@poppinss/types` — `OneOrMore`, `AsyncOrSync`, `LazyImport` — are not an
exception to this and do not count against the budget. They are vocabulary, not abstraction: they
name a shape that recurs everywhere and mean the same thing in every codebase that uses them, so a
reader resolves them from the name alone and never opens the definition.

Applied to the slot vocabulary: `Producible` is gone, inlined at both its uses. `Composable` is
renamed `Producer` and defined directly as `Nodeable | Resolveable | ZoneBuilder` — one hop from any
call site to the whole answer. The name is now an agent noun, which is what the type always meant: a
slot asks for something that *produces* its kind of node. `resolveProduced` becomes
`resolveZoneContent`, since "produced" no longer distinguishes it from anything.

## Consequences

- A widget group's slot reads as `Producer<Widget>[]`, and one hop shows all three things it accepts.
  The family narrowing [[0057]] requires and the zone transparency [[0060]] requires are both visible
  in the same declaration.
- `ZoneResolver` and `resolveZoneContent` spell out `Nodeable<Node> | Resolveable<Node>` rather than
  naming it. That the union excludes `ZoneBuilder` — which is the whole of [[0056]]'s no-zone-in-a-zone
  rule — is now legible where it is enforced instead of one file away.
- Two names in the chain were wrong and the chain is why. Collapsing a level exposes a bad name to the
  reader who can correct it.
- Deleting an alias is a rename across every call site. That cost is real and is accepted: it is paid
  once, whereas the reading cost was paid continuously.
- This record governs new aliases as much as existing ones. A union introduced for one call site is
  written at that call site.

## What this does not say

Not every alias is suspect. `Producer`, `Remapper`, `ViewContext` and `ResourceLoader` all survive
because each names something a reader would otherwise have to assemble. The rule bites only where an
alias's entire content is another alias, or where the name adds no word the definition did not
already contain.
