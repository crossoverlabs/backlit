# 0057. A container is named for the family it holds; chrome is a separate node

- Status: Accepted; chrome clause inverted by [[0070]], panel group refused by [[0071]] (2026-07-29)
- Date: 2026-07-27

## Context

[[0054]] settled that grouping is structure the tree carries, and deferred the container's name and
exact shape to "the record that introduces the block itself". This is that record. What [[0054]]
sketched was a single node — a block holding nodes, with an optional title — which quietly asks one
node to do two jobs: say which nodes form a set, and name the set for a reader.

Two ways of telling containers apart were tried first and both fail in ways worth recording, because
each is the obvious idea.

The first keeps one container and lets the renderer derive its arrangement from the children it
happens to hold: three card-shaped widgets tile, a lone table goes full width. This is [[0054]]'s own
bug class with the key changed from sibling position to child kind — structure recovered by
inspection rather than stated — and it has no answer at all for a mixed set. A container holding two
widgets and a table yields no shape to derive.

The second keeps two containers distinguished by visual weight: a heavier *section*, a lighter
*group*. Containers carry no data and no behaviour, so weight looks like the only axis they have. But
weight is arrangement, and a node named after it puts a screen in the protocol. A `cards` container
fails the same test from the other side: *card* is what a widget's renderer chose to draw, not what
the node is.

## Decision

**A container that groups is named for the node family it holds. A container that names a region is
chrome, and is a different node.**

A **group** is family-typed and chromeless. Its slot accepts one family, its whole statement is
"these are one set", and it carries nothing else. Today that is `widget-group`, whose slot is
`Widget[]` ([[0058]]). Its arrangement follows from what that family *is* — self-contained,
equally-weighted peers — and remains entirely the renderer's: a wrapping grid on web, a stack on
mobile, a list over MCP.

A **section** is chrome and family-agnostic. It carries a required `title` and an optional
`description`, holds `Block[]` in document order, and constrains nothing about what goes in it. The
title is required because chrome is the only reason the node exists; an untitled section is a wrapper
that says nothing.

```ts
export type SectionNode = {
  kind: 'section'
  title: string
  description?: string
  slots: { content: Block[] }
}

export type WidgetGroupNode = {
  kind: 'widget-group'
  slots: { content: Widget[] }
}
```

The naming rule is what bounds the vocabulary: **one group per family, not one per visual
treatment.** The list is therefore as long as the family list and never a judgement call. The
tripwire that keeps it honest is that a group exposes no layout knob — a `columns`, `wrap` or
`scroll` property is a screen named in the protocol and is refused by [[0025]] exactly as a grid API
is. Wrap counts, scroll affordances and separators are one surface's answer to a family's nature, and
live in the renderer where the author never sees them.

Neither node infers anything. A section lays its children out in document order; a group tiles its
family. Each renders by dispatch on `kind`, which is what the renderer already does for every other
node ([[0020]]).

## Consequences

- Tiling is authored rather than adjacent. `section → widget + widget + table` stacks in order, while
  `section → (widget-group → widget + widget) + table` tiles the pair. Same content, and the author
  decides by grouping — which is what [[0054]] was reaching for, now stated instead of inferred.
- A section may hold a section, and that is how subsections are written. Allowed explicitly so it is
  not relitigated.
- The view's `content` slot widens from `TableNode[]` to `Block[]`. This is the additive growth
  [[0009]] anticipated, not a change to what a slot is.
- Two container kinds on the original candidate list earn nothing. A *filters group* is unnecessary
  because [[0028]] already made the bar slot the one placement site for filter controls; a *details
  group* is the field group under another name, because [[0027]] makes a detail view a form in read
  mode and its children are labelled fields either way.
- The vocabulary grows with families rather than with designs. A `field-group` holding `Field[]`
  arrives with the form block, and lives inside it rather than in a view's content slot, because its
  slot accepts a different tier ([[0055]], [[0009]]).
- An *unnamed* set of mixed blocks is not expressible, since a section requires a title and a group
  requires a family. This costs nothing: an unnamed run of blocks in document order is precisely what
  the enclosing slot already is.
- [[0054]]'s single container is superseded by this pair. Its substance — grouping is structure,
  arrangement is the renderer's — is untouched; what changes is that naming a set and naming a region
  are two nodes, because one is a family constraint and the other is chrome.
