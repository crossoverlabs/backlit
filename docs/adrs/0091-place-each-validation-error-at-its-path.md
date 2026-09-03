# 0091. Place each validation error at its path

- Status: Accepted; terminology updated by the glossary; fieldless action
  errors are amended by [[0156]]
- Date: 2026-08-03

## Context

Action validation-error paths and react-hook-form control names use the same path syntax. The renderer can place errors without a mapping table.

## Decision

Store `resource` and `action` as separate properties on the form node. The host creates the action address.

For each validation error with a path, call react-hook-form `setError` for that path. Focus the first field with an error.

Put errors without paths at the start of the form. Store them under numbered root error keys so several messages remain visible.

Show a field error in place of its supporting description. Mark the field wrapper as invalid for visual and assistive-technology state.

Do not keep a second renderer error store for an RHF-backed form.
react-hook-form clears its errors on the next submission.

A fieldless `submitTo` action has no controls and no RHF instance. Its action
control keeps form-level response errors and clears them on the next
submission ([[0156]]).

Put error rendering in the common labeled field wrapper so all input blocks use it.

## Consequences

- Submitted keys, control names, and validation-error paths must remain equal.
- Nested and repeated fields use paths such as `shipTo.postcode` and `lines.0.qty`.
- An error path with no matching control is not shown.
- The submit control is disabled while a request is active.
- Success UI and screen-reader focus for only form-level errors remain open.
