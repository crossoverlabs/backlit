# 0145. Conditions read current form data; submission reads the DOM

- Status: Accepted; supersedes the value-retention rule of [[0082]]; its retention, condition-only and DOM-read rules are superseded by [[0152]]
- Date: 2026-08-19

## Context

The form has two data sources with different jobs.

Current form data starts with the initial data from the server. User edits
and client mutations update it. It can keep values for concealed fields and
can contain keys that have no field. Conditions need this complete data so
they can react to initial data and later changes.

The form element has the controls that can submit now. A concealed control
is not in the DOM. A disabled control is in the DOM but is not a successful
control. A hidden input is a successful control even though the user cannot
see it.

## Decision

Conditions read current form data. This is the initial data plus all later
user edits and client mutations. Conditions can read a key that has no
field. A concealed field can keep its value in current form data, and a
condition can still read that value.

Submission reads `FormData` from the form element. The browser's successful
control rules define the payload. A concealed control is unmounted and does
not submit. A disabled control does not submit. No tree projection creates
the payload.

The `hidden` field kind emits a hidden input. Use it only when a value must
submit without a visible control. A condition-only value does not need a
hidden field. It can exist in initial data and current form data without a
field.

Condition evaluation does not mask current form data. It needs no fixpoint,
and condition paths do not form a visibility dependency graph that the SDK
must check for cycles.

A field behind a reveal condition may lawfully be absent from the payload,
so its key must be optional in the action's schema. The form binding
checks this where the types allow.

## Consequences

- Initial data and current form data can hold condition-only values.
- A concealed value stays available to conditions and returns when its
  field returns. It does not submit because its control is not in the DOM.
- A hidden field has one purpose: put a value in the DOM payload without a
  visible control.
- Conditions can depend on concealed values. Authors must declare the full
  condition when a dependent must also become concealed.
- Paging patterns must not be built with reveal — an off-page value would
  not submit. Steps need their own mechanism.
- The renderer keeps current form data through unmount. It reads the payload
  from the DOM.
