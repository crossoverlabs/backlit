# 0002. The protocol declares only what a renderer cannot infer

- Status: Accepted
- Date: 2026-07-17

## Context

Relationship fields were first proposed with `displayHint: 'link' | 'text' | 'count'`.
Each option turned out to be something the protocol had no business saying:

- `count` — the renderer already holds the array. It can count it.
- `link` — the protocol cannot express a destination at all (see
  [0004](0004-protocol-is-routing-free.md)).
- `text` vs anything else — the renderer knows whether it is drawing a table cell or a
  detail view. The protocol does not.

A hint that looks like it answers "how do I display this" while dodging the real question
is worse than no hint, because it makes the field look renderable when it isn't.

## Decision

If a renderer can derive something from data it already holds, or from layout context it
alone knows, the protocol stays quiet about it.

Hints exist only where a kind has more than one rendering *and* the renderer has no
grounds to choose between them — a boolean as a check or a badge, a date input as a
picker or a text input. Where `format` already drives display, there is no `displayHint`.

`NumberField` carries `step` rather than an `inputHint`, because a number's input is
always an input; the increment is the only real knob.

## Consequences

- The contract stays small and renderers keep their autonomy.
- Authors cannot force a rendering the renderer disagrees with. If a genuine need appears,
  a hint gets added then — with the evidence attached.
- Every hint in the protocol should be defensible by naming the choice the renderer
  couldn't otherwise make.
