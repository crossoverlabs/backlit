# 0055. Slots define the node vocabulary: blocks, containers and hosts

- Status: Accepted
- Date: 2026-07-27

## Context

[[0026]] named three tiers — primitives, blocks, hosts — and allowed a zone to sit inside "a layout
block, such as a widget group". That clause does not survive scrutiny. There is no layout tier in the
vocabulary, and [[0025]] refuses arrangement outright, so "layout block" names no category anything can
check. It was a carve-out granted to a class that was never defined.

The question it was answering is real: which nodes may contain a zone, and which cannot? Answering it
by category invites the next carve-out. Answering it by a property of the node does not — and the
property was already sitting in the types. [[0009]] gave the view named slots; a node either has slots
or it does not, and that fact is declared, not argued.

## Decision

The slot is the structural fact the vocabulary is built on. Among nodes that carry other nodes, what
matters is where a slot's content comes from:

| | slots | content comes from | in a walk |
| --- | --- | --- | --- |
| **block** — table, chart, card | none | its own data | terminal |
| **container** — a grouping node | authored | the composition | descended through |
| **host** — the view, the zone | produced | its own callback | produced, or skipped |

A block holds data, not nodes: a table's children are cells bound to its rows. It has no slot, so the
question of what it may contain does not arise.

A container's slots are **authored** — their content is written in the composition and is known before
anything is fetched. A host's slots are **produced** — their content does not exist until its callback
has run. Both have slots; only the host has identity, state and a callback, and only the host is a
refresh boundary ([[0021]]).

The primitive tier is untouched: fields remain the leaf value tier ([[0018]], [[0026]]), and this record
concerns only nodes that hold nodes. A slot still declares what it accepts ([[0009]]) — having a slot is
what makes containment possible, not a promise to accept everything.

## Consequences

- [[0026]]'s layout-block clause is withdrawn. A container is not a category a node is admitted to; it
  is any block that declares an authored slot, which is a thing its author writes and a consumer can
  read off the type.
- The view and the zone are one kind of thing seen twice. The view is the root zone ([[0021]]), and
  "hosts are exactly two" stops being a rule to remember — there is one host kind, and the root is the
  one whose id is the view's.
- Where a zone may sit follows from the table above rather than from a list of permitted parents, and
  is settled in [[0056]].
- A block author who wants to hold zones declares an authored slot. One whose children come from its
  own fetch cannot declare one, so the constraint is structural rather than advisory.
- The authored-versus-produced split is what a walk keys on: descend into authored slots, stop at
  produced ones. That single rule replaces the ancestry bookkeeping [[0026]] called for.
