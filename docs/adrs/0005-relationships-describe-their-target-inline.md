# 0005. Relationships describe their target inline

- Status: Accepted; inline target superseded by [[0097]] — a relation's uses ride the hints
- Date: 2026-07-17

## Context

To render a ref, a renderer needs more than `target: 'orgs'`. It reads the org object out
of the row and then has to know two things the protocol was not saying: which key to
display, and which key identifies the record for addressing and for submitting a choice.
Without them the field is not renderable, however many display hints it carries.

Two ways to supply them:

1. The target resource declares its own title and identity once, and the renderer resolves
   across resources.
2. The relationship carries them inline.

Option 1 is less repetitive but needs a resource registry in the protocol and resolution
machinery in every renderer, and it assumes every ref to a resource wants to display the
same column.

## Decision

Relationships carry a self-contained target:

```ts
target: { resource, displayKey, linkIdentifier }
```

`RefField` extends it with an optional `selectionKey` and `selectionIdentifier` for the
picker, which fall back to the display pair when absent. The two diverge in real cases —
pretty URLs link by slug while the form submits an id — so they stay expressible, but the
common ref only states the display pair.

## Consequences

- A node is renderable in isolation. No registry, no cross-resource resolution.
- Refs to the same resource can display different columns.
- Every ref to `orgs` repeats `name` and `id`. That duplication is the SDK's resource layer
  to remove — per `shaping.md`, a resource exists precisely to avoid repeating what can be
  expressed once. The protocol stays flat and explicit; the authoring layer stays dry.
- `displayKey` surfaces exactly one column, so "show the org's name and logo" is not
  expressible. The upgrade is a recursive `fields: Field[]` on the target, deferred, and
  non-breaking when it arrives.
- The selection fallback is a rule the type cannot enforce. `@backlit/ui` must implement
  it; nothing in the contract records it today.
