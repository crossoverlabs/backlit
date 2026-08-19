# 0145. Conditions and submission read the visible data

- Status: Accepted; supersedes the value-retention rule of [[0082]]
- Date: 2026-08-19

## Context

Two datasets can feed condition evaluation: the full draft, or the draft
without concealed values. [[0082]] chose the full draft and let hidden
values submit. The prototype ran both; one argument swaps them. The full
draft loses the logical case: show the tax id when the account type is
company, and the account type moves away — the tax id's premise is gone,
so everything built on the tax id is invalid with it. No real case needs
the opposite. A disabled field is different: its value is on screen.

## Decision

One dataset feeds conditions and submission: the visible data — the draft
masked to the paths whose owner chain is shown. A concealed value has no
logical existence. It does not submit, and no condition reads it. Hiding a
controller therefore hides its dependents; the author does not repeat the
controller's condition.

The client stores only the draft. The visible data and the payload are
derived from the tree and the draft on demand, never stored, so they
cannot drift. Concealed values stay in the draft as memory only: a field
that returns, returns with its value.

The payload is the visible data minus disabled paths. This is the one
asymmetry: a disabled value is on screen, so conditions may read it; it is
not user input, so it does not travel. React Hook Form's own submit path
follows this rule — it clones its store and unsets the disabled names.

Masking is a fixpoint: hiding a value can hide further owners, so the mask
repeats until stable. The condition dependency graph must be acyclic. The
SDK walks the graph at emit and rejects a cycle with a branded error. The
client caps the loop and reports a defect as a guard.

Every draft key must have an owning field. A key without an owner does not
exist for logic or submission. Server context travels in the `hidden`
field kind: registered, submitting, readable by conditions, never drawn —
the counterpart of HTML's hidden input.

A field behind a reveal condition may lawfully be absent from the payload,
so its key must be optional in the action's schema. The form binding
checks this where the types allow.

## Consequences

- Chains collapse the way authors expect: the tax id hides with the
  company panel, without repeated conditions.
- An unstable evaluation is unrepresentable; a cycle is an authoring
  error at emit, not a rendering bug.
- A concealed value cannot leak into a payload or a condition. Re-reveal
  restores what the user typed.
- Extra keys in initial data stop existing. Server context needs a
  declared hidden field.
- Paging patterns must not be built with reveal — an off-page value would
  not submit. Steps need their own mechanism.
- The renderer keeps values through unmount (`shouldUnregister: false` in
  React Hook Form) and enforces the payload rule by projection, not by
  reading the DOM.
