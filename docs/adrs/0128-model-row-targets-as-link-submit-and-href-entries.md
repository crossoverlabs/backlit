# 0128. Model row targets as link, submit, and href entries

- Status: Accepted for link entries; the submit and href shapes are
  recorded as first shapes and reopened for design before they are built
- Date: 2026-08-17

## Context

A table row and, later, an actions bar need clickable entries. Three
different things can sit there: navigation to a view, a mutation, and a
plain external link. Each has different HTTP semantics.

The word "action" already has one precise meaning: a named server
mutation with a schema, invoked with `POST /:resource/actions/:action`.
An umbrella noun that also covers navigation produces sentences such as
"a row action that is a link" and makes documentation unclear.

Mutations must keep form semantics. HTTP puts side effects behind POST,
and in HTML a POST comes from a form. A standalone "button that runs an
action" would bypass that model. A field-less form already expresses a
mutation control ([[0080]] lineage); the entry vocabulary must not
reinvent it.

## Decision

Three entry builders, each named for the target it addresses:

- `linkTo(view, args, presentation?)` — leads to a view. GET, no side
  effect. `args` is a positional tuple that must match the view's
  declared params. Each element is a plain value ([[0127]]).
- `submitTo(action, args, presentation?)` — submits an action. `args`
  must match the action's declared params. The renderer gives the entry
  form semantics: it posts, and it asks for confirmation when the entry
  is destructive. The entry has no visible fields; the payload is an
  empty object, validated by the action's schema.
- `href(url, presentation?)` — leaves the application. A plain anchor.

`presentation` holds `text`, `icon`, `tooltip`, and `destructive`.

Naming rules:

- "Action" keeps its one meaning: a named server mutation.
- A list that accepts entries is named for its place — row actions, an
  actions bar. The place name never names one entry.

## Consequences

- Delete becomes expressible per row: a `submitTo` entry with
  `destructive: true`. No button concept is added to the protocol.
- The three builders are legal in every entry position with the same
  shapes. There is one API, not a scoped and an unscoped variant.
- The client can dispatch on the entry kind alone: link → navigation,
  submit → POST with confirmation flow, href → anchor.
- The open roadmap decisions on action placement and row argument
  mapping close: placement is an entry list, arguments are the `args`
  tuple.
