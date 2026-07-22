# 0028. A filter bar's state is host-owned; its rendering is placed in one bar slot

- Status: Accepted
- Date: 2026-07-22

## Context

[[0022]] put filters on the zone and separated ownership from placement, but left placement
loosely as "by name, anywhere" — which in one direction meant per-column popovers and in
another collapsed to a single fixed bar. Neither was right. A bar drawn by the host, above
its content, cannot match a card it belongs inside; only the block that owns that card knows
its sizing and colour. Yet a host of ten unrelated elements has no single element that
should carry the bar.

## Decision

State and rendering are owned separately. A filter's state — its declaration, its refresh
boundary, its URL namespace — is always the host's ([[0021]], [[0022]]). Where the bar draws
is a placement into exactly one bar slot, chosen from a closed set: the host itself, which
draws a standalone bar as its own section, or a single block that can carry a bar — a widget,
a table — which draws it inside its own chrome. Whichever renders it drives the enclosing
host's state; the author chooses the one location, the renderer paints it.

This narrows [[0022]]'s "anywhere by name" to a closed, semantic set of bar slots ([[0025]],
[[0009]]); arbitrary placement, including per-column popovers, is out of the protocol and
belongs to a custom block. The default is the host's own slot, which answers the
many-elements case — a standalone bar first, then the content. Delegating the bar to a block
is for the single-surface case, typically a host wrapping one widget, where that block also
renders its own title and description because only it knows the styling.

## Consequences

- At most one bar slot is filled per host; two is an authoring error and throws ([[0029]]).
- Delegation does not change refresh granularity: a block-rendered bar still refreshes the
  whole host, which is why per-element refresh means per-element hosts ([[0026]]).
- A host that delegates its bar and sets no title of its own renders as a bare refresh
  boundary; emptiness, not a flag, makes it transparent.
- The closed bar-slot set is the placement vocabulary; widening it is a new capability
  decision, not a layout convenience ([[0025]]).
