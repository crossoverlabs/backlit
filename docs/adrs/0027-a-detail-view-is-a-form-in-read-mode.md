# 0027. A detail view is a form in read mode

- Status: Accepted
- Date: 2026-07-22

## Context

Forms and detail screens looked like two problems. Both, in real apps, are titled sections
of rows: a label with a value, sometimes a description, sometimes an action beside the value
— a settings toggle, an inline edit. Modeled apart, they would grow two vocabularies for one
shape, and the pressure to add sections, columns and grids would arrive twice.

## Decision

Forms and details share one vocabulary and differ only on a read/write axis. A section is a
semantic group — a title, a description, its own actions — holding rows. A row pairs a
descriptor (a label, optionally a description or icon) with a value, and the value is
polymorphic: a displayed field, an input control, or an action. A field group expresses that
several fields belong together, which the renderer may lay on one line and wrap; this is how
"three fields then two" is said semantically, without a columns API ([[0025]]). Form steps
sequence sections for linear or wizard display.

A detail view is this vocabulary with fields in read mode; a form is it with fields in write
mode. The row whose value may be a control or an action is the single shape behind key-value
display, record properties and the settings-with-toggles pattern alike. This follows
[[0014]]: the field is the unit, and read versus write is a rendering axis over it, not a
second model.

## Consequences

- No separate detail vocabulary exists to fork from the form one; a screen is chosen by
  mode, not by node kind.
- Sections are semantic and welcome; columns, grids and cards stay positional and refused
  ([[0025]]). Bespoke form layout is a custom block.
- The value's polymorphism is deliberate: an action beside a label is not a special case but
  the ordinary shape.
- A form's submission and mutation lifecycle is a block concern still open at [[0023]]; this
  record settles structure, not mutation.
