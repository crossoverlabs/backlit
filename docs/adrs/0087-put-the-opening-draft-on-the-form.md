# 0087. Put the opening draft on the form

- Status: Accepted; its claim that an initial key without a field submits is
  superseded by [[0152]]
- Date: 2026-08-03

## Context

Create and edit forms need initial values. Resource fields are shared across tables, datalists, and several forms, so field-level defaults cannot define the correct initial values for each use.

## Decision

Use `withInitialData()` as the only form API for opening draft values. `FormNode.initial` contains the result. Do not add field-level defaults.

`FormInitial<Input>` checks top-level keys against the action input but types values as `unknown`. Raw adapter values can then pass through remappers during production.

Remap initial values against only the field blocks that enter the produced form tree. Each field block reports its field nodes while it is produced. The form remaps the matching draft section at that time.

Do not keep a separate field ledger. A block that is created but not placed reports and remaps nothing. The per-resolution accumulator ignores reports outside an active resolution.

## Consequences

- One API supports create and edit forms.
- An initial key without a visible field passes through as submission data.
- Field-name checks and remapping use the same produced field block.
- A form builder supports one active resolution at a time.
