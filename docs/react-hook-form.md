# How react-hook-form works

This document records what we verified about react-hook-form. It is a
reference, not a decision. The decisions that depend on it are [[0088]] and
[[0152]]. Verify it again after each upgrade.

- Version verified: 7.84.0
- Source read: `packages/ui/node_modules/react-hook-form/dist/index.esm.mjs`
- Date: 2026-09-02

Names in code font are functions in that file. Line numbers move between
releases, so search for the function name.

## Two objects

react-hook-form keeps two separate objects inside `createFormControl`:

- `_defaultValues`: a clone of the `defaultValues` option. It is read to seed a
  control when the control registers, and by `reset()`.
- `_formValues`: the store. `handleSubmit` clones this object into the payload.

The options object `shouldUnregister` decides how the two relate.

## `shouldUnregister: true`

This is what `@backlit/ui` uses ([[0088]], [[0152]]).

- The store starts empty: `_formValues = {}`.
- A key enters the store only when a control with that name registers. A key
  in `defaultValues` with no control never enters the store and never submits.
- When a control unmounts, its `ref` callback receives `null` and adds the
  name to `_names.unMount`. On the next render, `_removeUnmounted()` calls
  `unregister(name)`, which deletes the field and its store entry.
- When the control mounts again, it seeds from `_defaultValues` again. An edit
  made before the unmount is lost.
- `reset()` empties the store, then the mounted controls register and seed it
  again.

## `shouldUnregister: false`

- The store starts as a full clone of `_defaultValues`.
- Unmount only sets `field._f.mount = false`. The store entry stays.
- `handleSubmit` does not check `mount`. Every entry in the store submits.
- `reset()` puts a full clone of `_defaultValues` back.

## Registration

A native control spreads `register(name)`. During render, `register` creates
the field record and adds the name to `_names.mount`. When the `ref` callback
receives the element, `updateValidAndValue` runs:

- The key is in the store or in `_defaultValues`: `setFieldValue` writes the
  value into the DOM element (`ref.value`, `checked`, `selected`) and into the
  store.
- The key is in neither: `getFieldValue` reads the element's own value into
  the store (`''` for a text input, `false` for an unchecked checkbox).

A composed control uses `Controller`. `useController` calls `register` in a
ref during the first render, sets `mount` in an effect, and writes the store
through `field.onChange`.

## Change events

The `onChange` and `onBlur` handlers that `register` returns call the control's
`onChange`. It reads the element again with `getFieldValue(field._f)` and
writes the store. The store is a mirror of the DOM, updated at each event. It
is not read from the DOM at submit time.

`valueAsNumber` converts in `getFieldValueAs`: an empty string becomes `NaN`,
not `undefined` or `null`. `JSON.stringify` then sends `null`, and a
condition reads `NaN` as a filled number. `NumberInput` therefore uses
`setValueAs` and writes `undefined` for an empty input, which leaves the key
out of the payload.

## Submit

`handleSubmit(onValid)`:

1. Clones the store into `fieldValues`.
2. Runs the resolver or the built-in validation.
3. Deletes every name in `_names.disabled` from `fieldValues`.
4. Calls `onValid(fieldValues)` when there are no errors.

## Disabled

`register(name, { disabled: true })` and `<Controller disabled>` call
`_setDisabledField`, which adds the name to `_names.disabled`. `register`
returns a `disabled` prop for the element. The store keeps the value. Only the
payload loses it, at step 3 of submit.

Nothing else marks a field disabled. A control inside a native
`<fieldset disabled>` is disabled in the DOM, but react-hook-form does not
know, and the value submits.

## Reset

`reset()` with no argument:

1. Finds a mounted field with an HTML element and calls `form.reset()` on its
   closest `<form>`. That native reset restores the DOM `defaultValue` of
   every control.
2. Drops all field records (`_fields = {}`) and all name sets, including
   `_names.mount` and `_names.disabled`.
3. Sets the store to `{}` (`shouldUnregister: true`) or a clone of
   `_defaultValues` (`false`).
4. Notifies subscribers with `name: undefined`, so every watcher refreshes.

Controls then register again on the next render.

## Subscriptions

`useWatch({ name })` subscribes through `control._subscribe`. A change signal
carries the changed name. `shouldSubscribeByName` matches by prefix in both
directions: a watcher on `lines` sees a change to `lines.0.quantity`, and a
watcher on `lines.0.quantity` sees a change to `lines`. A signal with no name,
such as `reset()`, reaches every watcher.

Without `compute`, an array `name` produces a new array on each matching
signal, so the component re-renders on each one. With `compute`, the state
updates only when the computed value is not deep-equal to the previous one.
`compute` is a public option in 7.84.0.

`useFormContext()` returns `null` outside `FormProvider`.

## Field arrays

`useFieldArray` keeps row values on unmount only with `shouldUnregister:
false`. With `true`, it calls `unregister(name)` on unmount.

## Verified by test

This test ran against 7.84.0 in jsdom on 2026-09-02:

- Render `useForm({ shouldUnregister, defaultValues: { name: 'initial' } })`
  with one registered input.
- Type `edited`. Unmount the input. Mount it again.

| `shouldUnregister` | store after unmount  | input value after remount |
| ------------------ | -------------------- | ------------------------- |
| `true`             | `{}`                 | `initial`                 |
| `false`            | `{ name: 'edited' }` | `edited`                  |

Run the same test after an upgrade before you trust this document.
