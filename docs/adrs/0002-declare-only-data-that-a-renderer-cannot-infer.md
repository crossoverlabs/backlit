# 0002. Declare only data that a renderer cannot infer

- Status: Accepted; amended by [[0119]]
- Date: 2026-07-17

## Context

The first relation design included display choices for count, link, and text. A renderer
can count an array. The protocol does not define routes. The renderer also knows its own
display context.

## Decision

Do not add protocol data that a renderer can infer from existing data or display context.

Add a variant only when one role and field kind have more than one valid behavior and the
renderer cannot select one. For example, a boolean display can use a check or badge. A
date input can use a picker or text control.

`NumberField` uses `step` instead of an input variant because step is the required numeric
control setting.

Add a role only when it defines a reusable representation with a different wire-data
requirement. Do not add a role for layout or block-specific composition ([[0119]]).

## Consequences

- The contract stays small.
- Renderers control presentation.
- Each variant must identify a decision that the renderer cannot make without author
  data.
