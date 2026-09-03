# 0156. Use `submitTo` for small action forms

- Status: Accepted; supersedes the submit decision in [[0128]]
- Date: 2026-09-03

## Context

An action can be placed on a view, on a row, or on a selection. In each
place, the action can submit immediately or first ask the user for a small
amount of input.

An author should not have to create and place a full form only to show one
submit button. The protocol must still give the action one complete form
target. A second mutation protocol for buttons would duplicate action
handling.

A small action dialog and a full form dialog have different requirements.
The small dialog needs confirmation or a fixed set of fields. A full form
can need blocks, sections, conditions, zones, and data loaded for that
specific request.

## Decision

Use `submitTo(action, args?, presentation?)` for a small action form. It is
valid in view, row, and selection action positions. These positions supply
different data, but they do not create different target kinds.

`submitTo` accepts the action definition directly. It does not accept a thunk.
Authors call it inside a view resolver, after resource modules are initialized.

An action target uses `kind: 'action'` and contains a complete `FormNode` with
its own action address. `submitTo` describes how the author creates the target.
The protocol kind describes the capability that the target invokes.

`submitTo` supports these forms:

- With no dialog, it shows a submit control and submits directly.
- With a dialog and no fields, it asks for confirmation and then submits.
- With a dialog and fields, it collects a small payload and then submits.

Action args complete the action address. They are not part of the payload
([[0098]]). The form payload contains the values of its controls in the DOM.
Initial data can contain other values, but a value without a mounted field
control is not submitted ([[0152]]). A regular form submits its current
control values. A `submitTo` form submits only the controls owned by that
form.

Dialog configuration is optional. It can define its title, description,
and submit label. Trigger presentation, dialog configuration, action args,
and initial values can use the data available at the placement, including
the current row. Args, trigger presentation, and dialog configuration each
accept one optional value or callback. Their individual members do not
accept callbacks.

The presentation can contain `skip` and `disabled`. `skip: true` removes the
complete action from that placement. `disabled: true` emits only a disabled
action control. It does not carry a target reference, form, args, or dialog.
`skip` is authoring state and does not travel in the protocol. `disabled`
travels with the action presentation.

The producer resolves presentation state before other row data. When
`skip` or `disabled` is true, it does not call the args callback or the dialog
callback. It also does not resolve initial data. An args callback cannot use
`undefined` to skip an action. For an active action, it must return all args
that the action declares. A missing or incomplete args tuple is an authoring
error and stops node creation.

`withInitialData` is optional. A target outside a repeated block can use it
to set initial data explicitly. A table action uses its source row as the
form initial data. The regular form lifecycle converts each declared field
for the input role and invokes its per-record configuration. The resolved
field values travel in the action value for that row. The renderer overlays
them on the current protocol row.

`ActionTargetBuilder` holds a regular `FormBuilder`. Its fixed fields use the
regular form field API. `ActionTargetBuilder.setFields` keeps the field block
returned by `FormBuilder.fields`. It gives that block and the current request
context to `FormBuilder.serialize`.

`FormBuilder` owns field serialization. Its normal resolve path collects the
field data from its resolved content. Its `serialize` method resolves the
given field blocks. Both paths use the same private rules for the form target,
lookup checks, and initial-value conversion. An action target does not keep a
request context or a second field-binding model.

The field set declared by `submitTo` is static. Every occurrence has the
same fields in the same order. Field configuration can read the data that is
available at its placement. The field set cannot change by row. `submitTo`
does not accept arbitrary blocks, sections, conditions, zones, or other
full-form composition. Fields are valid only when the action target has a
dialog.

Current form values use the regular form's submit control. A `submitTo`
target owns a separate form and does not collect values from another form.

The renderer uses these ownership rules:

- A regular `form()` node mounts one HTML `form` and one RHF instance.
- A fieldless `submitTo` action mounts neither. It sends an empty payload
  through the normal action request and response path.
- A `submitTo` action with fields must open a dialog. The dialog mounts its
  HTML `form` and RHF instance only while it is open.
- `FormRoot` owns all RHF setup, field errors, and field submission. Action
  renderers do not create a second RHF path.

These rules let a regular form contain an action control. A fieldless action
does not create a nested HTML form. A field action is in a dialog portal, so
its HTML form is outside the regular form in the document.

When an action needs a full form, create a view that contains a regular form
and open that view with `visitTo` in `modal` or `drawer` mode ([[0137]],
[[0138]]). The server then produces the complete view for the current args.

A regular `FormNode` cannot occur in the content slot of another regular
`FormNode`. A producer must reject that structure ([[0029]]). An action form
is not content. Its renderer follows the ownership rules above.

Action targets in repeated blocks use the stable-field split in [[0155]].
The form structure is in the target registry when an active action uses it.
The enabled action value contains the resolved args, trigger presentation,
dialog configuration, and submit wording. A disabled action value contains
only its presentation. The renderer overlays action form initial data on the
current row.

## Consequences

- Fieldless actions use the same action and validation path as full forms.
- Fieldless actions do not add dormant HTML forms or RHF instances to a page.
- A table with fieldless row actions does not mount one form per row.
- An action dialog with fields mounts one regular `FormRoot` while open.
- Confirmation is explicit dialog configuration. It is not inferred from a
  destructive presentation value.
- A table action value contains the input-role values of its declared fields.
- Skipped actions do not produce row action values.
- Disabled actions produce controls without active forms or dialogs.
- Missing action args fail at the authoring boundary.
- Small action dialogs do not make a separate view request.
- Full and dynamic forms use views, routing, and the regular form API.
- The exact selection encoding and placement APIs remain separate design
  decisions.
- Direct hidden fields are not supported. Adding them requires a new decision
  about the fieldless rendering rule.
