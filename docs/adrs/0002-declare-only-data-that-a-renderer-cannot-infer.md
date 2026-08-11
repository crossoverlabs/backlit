# 0002. Declare only data that a renderer cannot infer

- Status: Accepted
- Date: 2026-07-17

## Context

The first relation design included display hints for count, link, and text. A renderer
can count an array. The protocol does not define routes. The renderer also knows its own
display context.

## Decision

Do not add protocol data that a renderer can infer from existing data or display context.

Add a hint only when the field has more than one valid display or input behavior and the
renderer cannot select one. For example, a boolean can use a check or badge. A date input
can use a picker or text control.

`NumberField` uses `step` instead of an input hint because step is the required numeric
control setting.

## Consequences

- The contract stays small.
- Renderers control presentation.
- Each hint must identify a decision that the renderer cannot make without author data.
