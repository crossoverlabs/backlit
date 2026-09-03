# 0088. Keep form values in the DOM and use react-hook-form for tracking

- Status: Accepted; the CSS-hiding rule for reveal is superseded by [[0152]];
  the RHF ownership scope is amended by [[0156]]
- Date: 2026-08-03

## Context

A payload-driven renderer does not have a static form-value type. TanStack Form depends on that type for field names and did not provide a usable loose instance type. A prototype showed that uncontrolled DOM inputs matched the required reveal and zone behavior.

## Decision

Use uncontrolled controls. The DOM owns input values. Do not copy the complete draft into React state.

Use react-hook-form for registration, subscriptions, initial values, repeaters,
and removal tracking.

A regular form creates react-hook-form with node `initial` as `defaultValues`
and `shouldUnregister: true`. It provides `FormProvider`. A `submitTo` dialog
with fields uses the same form owner. A fieldless `submitTo` action creates no
react-hook-form instance ([[0156]]).

Native controls register by reference. Composed controls use `Controller`. Input primitive properties are `{ field, name }`; they do not receive a controlled `value` property.

`shouldUnregister: true` is required. When a zone response removes a control, its value leaves the form draft. Reveal conditions use CSS hiding so values remain registered.

## Consequences

- `@backlit/ui` has a runtime dependency on `react-hook-form`.
- Each react-hook-form upgrade must verify `shouldUnregister` with `useFieldArray`.
- Registered controls must forward references.
- Clear uses `form.reset()` to restore `defaultValues`.
- A future form library must work with runtime field names and payload-driven forms.
