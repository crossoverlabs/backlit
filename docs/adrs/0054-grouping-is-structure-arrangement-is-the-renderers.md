# 0054. Grouping is structure; arrangement is the renderer's

- Status: Accepted; container vocabulary settled by [[0057]] (2026-07-27)
- Date: 2026-07-27

## Context

[[0025]] keeps position out of the protocol: a container earns a place only when it names meaning,
and "these three side by side" is refused as layout the renderer owns. Read too far, that leaves the
view with a bare list of content and the renderer with exactly one arrangement decision — draw them
in order. The first real dashboard breaks on it. Three figures across the top and a table beneath
cannot be said at all.

The tempting repair is a renderer heuristic: a run of widget-bearing siblings becomes a row. It was
tried in a prototype and it works until the moment a fourth card belongs *below* the table, or one
widget should stand alone, or a second row is wanted — at which point the author has no way to say
so, and the arrangement is decided by sibling order they did not think they were authoring.

The confusion is between two things [[0025]] did not separate. *Arrangement* is how a set of nodes is
drawn — a row, a stack, a grid — and is genuinely the renderer's, because it differs per surface.
*Grouping* is which nodes form the set in the first place, and that is a fact about the content that
no renderer can recover.

## Decision

Grouping is structure and lives in the tree. Arrangement stays the renderer's.

A renderer may decide how a container's children are laid out; it must never infer which siblings
form a group. Nothing in a payload is arranged by reading its neighbours. A page shape that needs
"these, then that" needs a container node to say so, and the protocol carries one — a block that
holds nodes, with an optional title. Its name and exact shape land with the record that introduces
the block itself, in the spirit of [[0009]]: the container arrives with the vocabulary that makes it
meaningful.

This refines rather than reverses [[0025]]. The test it sets — meaning or position — is unchanged; what
is added is that naming a set *is* meaning. "These three figures are one set" is a statement about the
content; "these three figures are in a row" is a statement about a screen, and stays out.

The corollary is that grouping and refresh are the same authoring decision, which is [[0021]] seen from
the layout side. Three figures may be one zone holding three widgets — one query, one boundary, the
zone itself the group — or three zones inside a container — three queries, three boundaries. The two
render alike and differ only in what reloads together.

## Consequences

- A view whose content is more than one kind of thing needs a container, so containers are ordinary
  rather than exotic, and a zone inside one is the normal case ([[0056]]).
- The renderer keeps its freedom, scoped: it arranges a set the tree declared, and two renderers may
  arrange the same set very differently ([[0009]]).
- An untitled container is legal. "These belong together" is the meaning; a title is chrome the author
  adds when the set deserves a name.
- A renderer that wants a bespoke arrangement of ungrouped siblings is writing a custom block, which
  is where [[0025]] already sends bespoke layout.
- The heuristic is now a bug class with a name: any rule of the form "if the previous sibling was X"
  is inferring structure the protocol declines to state, and is wrong by this record.

## Amendment (2026-07-27)

[[0057]] is the record this one defers to, and it settles the container as two nodes rather than the
single "block that holds nodes, with an optional title" sketched above. A group is family-typed and
carries no chrome; a section carries a required title and holds blocks of any kind. The split is not
by visual weight — that was tried and rejected — but by job: constraining a family and naming a
region are different statements.

The substance here is untouched. Grouping remains structure the tree carries, arrangement remains the
renderer's, and the untitled container this record legalised is the group. [[0057]] also widens the
bug class named above: deriving a container's arrangement from the *kinds of its children* is the
same inference as reading its siblings, and fails outright on a mixed set.
