# 0060. A zone is typed by what it produces

- Status: Accepted; tier of the typing settled by [[0061]] (2026-07-27)
- Date: 2026-07-27

## Context

[[0057]] narrows a widget group's slot to `Widget[]`: the family constraint is what makes it a group
of widgets rather than a second way to say section. [[0054]] describes the same three figures as
optionally being "three zones inside a container — three queries, three boundaries", which is how a
dashboard gets per-widget refresh.

Written naively those collide. A zone node dropped into a `Widget[]` slot is not a widget and does
not type-check, and widening the slot to admit zones in general would undo the narrowing — a group
that accepts zones accepts anything a zone can produce, which is everything.

The collision is only apparent, and it comes from treating a zone as a kind of content. It is not.
A zone is a boundary around content: identity, state, and a callback ([[0021]]). What sits in the
slot, once the callback has run, is whatever the callback produced.

## Decision

**A zone is generic over what it produces, and is admissible wherever that production is.** A zone
producing a widget may sit in any slot that accepts a widget; a zone producing a table may not. The
slot keeps its family and the zone is transparent to it, so [[0057]]'s narrowing and [[0054]]'s
per-element refresh stop being in tension.

The consequence for the zone's own design is that a zone's produced type must be inferable at the
type level rather than erased to a node union. A zone whose callback returns an untyped or
conditionally-shaped payload cannot satisfy a family-typed slot, and that is the constraint this
record places on the work rather than an obstacle to it.

What this does **not** settle: the zone node's own shape, how the produced type is expressed in a
slot — whether a slot is written as an explicit `Widget | Zone<Widget>` or the zone folds into the
family some other way — and the producer API [[0056]] deliberately left open. Those land together
with zones, with both a container and a zone in hand.

## Consequences

- [[0054]]'s "three zones inside a container" is buildable, and the difference between one zone
  holding three widgets and three zones holding one each stays what that record says it is: a choice
  about what reloads together, not about what may be composed.
- [[0057]] is not weakened by refresh requirements. A group's slot never widens to admit a boundary,
  which is what would have turned the family constraint into a formality.
- A zone is judged for admissibility by its production, so the same zone kind is legal in one slot
  and illegal in another. That is the intended behaviour, not an edge case.
- Type inference through the zone's callback becomes a requirement of the zone design, and needs to
  be proven before the zone's shape is fixed. If it cannot be made to work, this record is what gets
  revisited — not [[0057]].

## Amendment (2026-07-27)

This record never says which tier the typing belongs to, and two of its sentences pull in opposite
directions when read as claims about the protocol. *"Admissible wherever that production is"* reads
as a zone node standing in the slot; *"what sits in the slot, once the callback has run, is whatever
the callback produced"* reads as the zone being erased before serialization. Both readings were built
before the ambiguity was noticed.

[[0061]] settles it: the typing is the **SDK's**. `ZoneBuilder<Produces>` carries the type parameter
and refuses a table-producing zone at a `Widget[]` call site; the wire node is plain, and content
slots widen by a plain union rather than by a generic. The wire does not restate a constraint the
producer has already enforced, and could not enforce it anyway.

The requirement in the last consequence above is met. Inference through the callback works — through
one node, several nodes, and async callbacks — and the family check survives it: a stat-producing
zone is accepted in a widget group and a table-producing one is rejected. Zone-in-zone is refused at
the same seam, which this record did not anticipate needing.

The substance is unchanged. A zone is still typed by what it produces, [[0057]]'s narrowing still
holds, and [[0054]]'s per-element refresh is still buildable.
