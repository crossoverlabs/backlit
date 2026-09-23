# 0195. Attach the callback of a definition with `use`

- Status: Accepted; amends [[0094]] and [[0099]]; amended 2026-09-23 (a second
  `use` call replaces the callback)
- Date: 2026-09-22

## Context

A view, an action, or a lookup is created with its callback as the last
argument: `resource.view('edit', ['id'], async (ctx, view) => ...)`. The
constant that holds it is referenced by other definitions: a list links to the
edit view, and the edit view redirects to the list. That is a cycle, and every
app with a create, an edit, and a list has one.

TypeScript refuses the cycle. The type of a constant with no annotation comes
from its initializer. When the initializer is a call with type parameters, the
checker infers them, and to infer from a callback it computes the callback's
return type from its body. The body names the other constant, whose initializer
names this one. The checker reports that the constant is referenced in its own
initializer and gives it `any`.

The newsletter demo carries five `ViewDefinition<'newsletters', 'edit', readonly
['id']>` annotations for this reason, and the bullmq demo carries more. Each one
restates the resource, the name, and the params that the call next to it already
says. A thunk does not help, because a thunk is a callback with the same eager
treatment. A resolver written as a separate function needs its own annotation,
which restates the params again.

The checker walks a callback's body eagerly only when the call that receives it
has type parameters to infer. A method with no type parameters, on a definition
whose type parameters are already fixed, does not.

## Decision

A definition is created without its callback, and the callback is attached with
`use`:

```ts
const draftEdit = newsletters.view('edit', ['id']).use(async (ctx, view) => { ... })
const newsletterList = newsletters.view('list', listAtoms).use(async (ctx, view) => { ... })
const updateDraft = newsletters.action('update', ['id'], draftSchema).use(async (ctx) => { ... })
const picker = customers.lookup('picker').use(async (ctx, lookup) => { ... })
```

- `view`, `action`, and `lookup` take what fixes the definition's type: the
  name, the params, the atoms, the schema. They return the definition with no
  callback.
- `use` on a view or an action is a method with no type parameters. It takes
  the callback typed from the definition and returns the definition, with its
  type written out and not `this`. The constant's type is settled before the
  body is looked at, so a reference to another constant inside the body is not
  a cycle.
- `use` on a lookup infers the declared fields from the callback, because the
  fields come from what the resolver sets on the builder. A lookup is
  referenced by an input variant of a field and not by another callback, so
  the inference meets no cycle.
- A second `use` call replaces the earlier callback. Code that generates a
  definition with a default callback, for example a model resource, then lets
  the author attach a different callback with `use`.
- A definition with no callback is refused when the app loads its resource,
  with the kind, the name, and the resource in the message. A forgotten `use`
  fails at the first request to that resource.
- The inline form is removed. Two forms for one thing is a question at every
  call, and the inline form works only until an app grows a cycle.
- `zone` keeps its callback inline. A zone is not a constant that other
  definitions reference, and it infers its node type from the callback.

A type test in the SDK pins the behavior: two views that reference each other
through `use`, with no annotation, compile. A TypeScript release that changes
the rule fails that test.

## Consequences

- `ViewDefinition`, `ActionDefinition`, and `LookupDefinition` gain `use` and
  lose the callback from their constructors. `Resource.view`, `action`, and
  `lookup` lose their callback overloads.
- `App.loadResource` checks every definition of the loaded resource for a
  callback.
- Every `view`, `action`, and `lookup` call in the demos, the docs examples,
  the docs prose, and the tests moves its callback into `use`.
- The `ViewDefinition<...>` annotations in the demos go.
