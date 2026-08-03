# 0088. Form state is the DOM's; react-hook-form is the bookkeeping

- Status: Accepted
- Date: 2026-08-03

## Context

The throwaway prototype built the same order form three times to choose the renderer's
form-state model, and the findings would die with the prototype if they were not recorded
here.

**TanStack Form** is out on a finding, not a preference. It derives valid field names from
the values type, and a payload-driven renderer only ever has `Record<string, unknown>` —
so `DeepKeys` collapses to `never`, no field name type-checks, and the type-safety the
library exists for is unusable at exactly this seam. Worse, there is no loose type to hold
an instance by: `AnyFormApi` lacks the React half (`.Field`, `.Subscribe`) and the full
type takes twelve parameters, so the prototype held it as `any`. A library whose main
asset is inert here and whose instance cannot be named is the wrong dependency.

**The DOM-as-state version** proved the semantics Backlit needs are the platform's own. A
value exists exactly when its input is in the document, which makes [[0082]]'s two
behaviours the difference between two ways of not showing something: a reveal turned off
hides inputs that stay in the document (values kept), a zone's new answer removes the old
inputs from it (values gone). No store, no unregister logic — the entire state layer was
`FormData`, a `nest()` helper and one subscription hook.

**The react-hook-form version** showed the same uncontrolled model with the bookkeeping
bought rather than written: RHF is ref-based, so the DOM still owns the values, while
`defaultValues` seeds them, `useWatch` subscribes to them, `useFieldArray` will carry the
repeater, and `shouldUnregister: true` makes leave-the-document mean lose-the-value — zone
invalidation for free. The prototype ran it with `useFieldArray` deliberately combined
against the docs' warning, and verified the pruning is caused by unregistration itself,
not by the render-subscribing `watch` beside it.

## Decision

**Controls are uncontrolled and the DOM owns every value.** The renderer never holds a
draft in React state; nothing re-renders on a keystroke.

**react-hook-form supplies the bookkeeping on top.** The form block creates the instance —
`defaultValues` from the node's `initial`, `shouldUnregister: true` — and provides RHF's
own `FormProvider`. Input primitives reach the wiring through context and receive only
`{ field, name }`: no value prop, no handlers threaded through the tree. A native control
registers by ref; a composed control (the select popup) goes through `Controller`, which
is the same wiring with the value handed over explicitly.

**`shouldUnregister` is a load-bearing choice, not a default taken.** It is the seam
[[0082]]'s "a zone invalidates" rides: when a zone's new answer unmounts a control, RHF
drops its value, which is the DOM-as-state semantic bought as configuration.

## Consequences

- `@backlit/ui` gains `react-hook-form` as a real runtime dependency — the one cost the
  DOM-only version avoided — paid for `useFieldArray` ahead of the repeater and for not
  maintaining our own subscription and pruning machinery.
- The dependency's load-bearing configuration is the combination RHF's docs warn about
  (`shouldUnregister` with `useFieldArray`). The prototype verified it; an RHF upgrade
  must re-verify it, and this record is where the upgrade learns that.
- The input-primitive contract is fixed by the model: uncontrolled `{ field, name }`
  ([[0020]]'s registry, second target). A registered control must forward a ref; reveal
  ([[0082]]) will hide with CSS rather than unmount, precisely so values survive.
- Clear is the platform's reset: `form.reset()` back to `defaultValues`, nothing custom.
- TanStack's collapse generalises into a test for any future library at this seam: the
  renderer is payload-driven, so anything whose value derives from a static values type
  has nothing to derive from here.
