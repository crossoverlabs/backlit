# 0054. Put grouping in the protocol and arrangement in the renderer

- Status: Accepted; container types defined by [[0057]] (2026-07-27)
- Date: 2026-07-27

## Context

The protocol must not define layout positions ([[0025]]). However, a renderer cannot know which adjacent nodes form a meaningful group.

## Decision

Grouping is protocol structure. Arrangement belongs to the renderer.

A renderer can decide how to arrange children inside a declared group. It must not infer a group from sibling order or node kinds.

Grouping and refresh are related but separate. One zone with three widgets has one refresh boundary. Three zones inside one group have three refresh boundaries.

## Consequences

- Authors declare which nodes form a group.
- Renderers can arrange the same group differently.
- A group can have no title.
- Rules based on adjacent siblings are invalid structure inference.

## Amendment (2026-07-27)

[[0057]] defines two container nodes:

- A group limits children to one family and has no title.
- A section has a required title and can contain different block kinds.

This does not change the separation between grouping and arrangement.
