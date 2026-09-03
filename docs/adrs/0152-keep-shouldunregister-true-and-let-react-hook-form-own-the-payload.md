# 0152. Keep `shouldUnregister: true` and let react-hook-form own the payload

- Status: Accepted; supersedes the CSS-hiding rule of [[0088]], the retention
  and condition-only rules of [[0145]] and [[0150]], and the enable attachment
  list of [[0150]]; the RHF ownership scope is amended by [[0156]]
- Date: 2026-09-02

## Context

The renderer needs reveal and enable conditions on in-form nodes ([[0149]],
[[0150]]). [[0145]] says that current form data keeps a concealed value, that a
condition can read a key with no field, and that submission reads the DOM.
[[0088]] says that reveal uses CSS hiding so values stay registered.

We traced react-hook-form 7.84.0 and ran a test of unmount and remount. The
results are in [react-hook-form.md](../react-hook-form.md). Three facts decide
this ADR:

- With `shouldUnregister: true`, the store holds one entry per registered
  control. A key in `defaultValues` with no control never enters the store. An
  unmounted control leaves the store. A remounted control seeds again from
  `defaultValues`, so an edit made before it was concealed is lost.
- With `shouldUnregister: false`, the store starts as a clone of
  `defaultValues` and keeps every entry through unmount. `handleSubmit` does
  not check which controls are mounted. The renderer would have to keep its own
  list of mounted and enabled controls and pick the payload from the store.
- `handleSubmit` removes the values of controls registered with
  `disabled: true` from the payload and keeps them in the store.

A renderer-side list of successful controls is one hook call per input
primitive. It is bounded, but every future control must also get it right, and
its only gain is that an edit survives conceal-and-return.

## Decision

Each RHF-backed form keeps `shouldUnregister: true`. This includes a regular
form and a `submitTo` dialog with fields. React-hook-form decides its payload:
a control that is in the DOM submits, and a control that left the DOM does not.

A fieldless `submitTo` action creates no RHF instance or HTML form. It submits
an empty object through the common action path ([[0156]]).

Reveal unmounts. A concealed node renders nothing. Its values leave the store
and the payload. When the node returns, its controls seed from `initial` again.
A condition that reads a concealed field reads `undefined`, so a dependent
condition conceals on its own. An author does not repeat the parent condition.

Only a field carries `enable`. A panel, a section, and a form-fields block
carry `reveal` only: a block is shown or hidden, a control is disabled. The
contract names the two: `Revealed` for a block, `Conditioned` (`Revealed` and
`Enabled`) for a field. `enableWhen()` on a form-fields block is a shortcut.
At emit, the SDK copies the condition to each field in the block that has no
enable condition of its own. A field's own condition wins.

Enable uses react-hook-form's `disabled`. The component that draws a field
evaluates `field.enable` and passes the result as a `disabled` prop to the
input primitive. The primitive passes it to `register(name, { disabled })` or
to `Controller`. React-hook-form disables the DOM control, keeps its value in
the store, and removes it from the payload at submit.

A condition path must have a field in the form. A value the person never edits
reaches the store through a hidden field. There are no condition-only keys.

Conditions read the store through `useWatch` with `compute`, so a gate
re-renders only when its result changes.

## Consequences

- No renderer code tracks which controls submit from an RHF-backed form.
- An edit made before a field was concealed does not survive its return.
- [[0088]]: reveal no longer uses CSS hiding. Its `shouldUnregister: true`
  rule stands.
- [[0145]]: submission reads react-hook-form's store, which mirrors the DOM at
  the last change event. Current form data does not keep concealed values, and
  there are no condition-only keys.
- [[0150]]: `withInitialData` cannot supply a condition path without a field.
  The SDK throws `E_CONDITION_PATH_WITHOUT_FIELD` at resolve when a predicate
  path or a `ref` path has no field in the form, or has a `has` field, which
  draws no control. A quantifier's array path and the row paths under it are
  not checked until the repeater exists and owns them ([[0147]]).
- Each react-hook-form upgrade re-verifies the facts in
  [react-hook-form.md](../react-hook-form.md).
