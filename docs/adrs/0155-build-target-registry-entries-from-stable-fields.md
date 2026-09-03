# 0155. Build target registry entries from stable fields

- Status: Accepted; supersedes [[0129]]
- Date: 2026-09-03

## Context

A repeated block can place the same target on many rows. The protocol must
not repeat the parts that define the target, but each row must retain the
values that apply to that row.

[[0129]] put only the target address in the registry. It put all other
fields on every row. This rule is too narrow. An action target can contain a
form with a stable action address and stable fields. These fields also
belong to the target definition.

The authoring API can accept either a value or a callback for convenience.
This syntax does not define which part of the target is stable. For example,
button text is row presentation even when the author supplies one value.

## Decision

Each target kind classifies each field in its protocol structure as a
stable field or a row field. This classification can continue into a nested
structure, such as the form inside an action target.

- A stable field defines the target and cannot vary by row. The target
  registry contains it.
- A row field describes one target occurrence. The row contains it.

This classification is part of the target kind. It does not depend on
whether the author supplied a value or a callback. The producer does not
compare resolved row values to find stable fields. A row field stays on the
row even when every row has the same value.

A registry entry contains the stable projection of one target. Two targets
can share an entry only when their stable projections are equal. A row
target contains the registry index and its resolved row projection. The
renderer joins both projections before it handles the target.

For a visit target, the stable fields include its kind, view address, and
display mode. Its args, control presentation, and presence are row fields.
A `linkTo` attachment has the same stable address and per-record args, but it
completes on its field or table row instead of defining a standalone control
([[0157]]).

For an action target, the stable fields include `kind: 'action'` and stable
form structure: the form kind, action address, declared field set, and stable
field configuration. Its action args, trigger presentation, dialog
configuration, submit wording, disabled state, presence, and resolved initial
field values are row fields. The action value contains only initial values for
the action fields. It does not copy the complete source row. A disabled row
carries no registry index. It renders only a disabled control. A stable form
enters the registry only when an enabled row action refers to it. After the
renderer joins an enabled target's projections, the result is a complete form
with its own target.

The client starts a table action from the current protocol row. It overlays
the action field values on that row. This keeps the row available to each
action layer and lets the action-specific input value replace the table's
display value for the same field.

This split applies to target registries in repeated blocks. A target placed
directly on a view can remain complete because there is no row data to
deduplicate. It uses the same stable-field and row-field definitions.

## Consequences

- A target registry can contain more than an address.
- Stable form structure is stored once for all rows.
- The current row remains available to every row-specific layer.
- A row action carries only its action-specific initial field values.
- Constant presentation can repeat on rows. The protocol structure remains
  predictable and does not depend on the current data set.
- Adding a target field requires a clear decision about which part owns it.

## Current limits

A repeated action uses its source row as the candidate initial data. An
explicit `withInitialData` call does not replace that row. This precedence can
change in a later decision.

If action input remapping rejects a field value, the action value omits it. If
the table row also carries that field for display, the client base row can
still supply that display value to the input. The remapping defect is still
reported. This fallback is accepted for now.
