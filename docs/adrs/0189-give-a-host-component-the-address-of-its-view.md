# 0189. Give a host component the address of its view

- Status: Accepted; builds on [[0171]] and [[0177]]
- Date: 2026-09-18

## Context

A host replaces parts of the renderer with its own components. The blocks
registry, the primitives registry, and the icons are examples. A host component
gets the node or the value that it draws. It does not get the location where it
draws it.

The Markdown preview shows the problem. A host registers one component as
`blocks['markdown-preview']` ([[0177]]). Each Markdown field of the app uses
this component, and the component gets `{ source: string }`. It can read the
other fields of the form with `useFormValues()` ([[0171]]).

The newsletter demo has two Markdown fields. One is the body of a newsletter
draft. The other is the body of the confirmation email, on a settings page. The
two emails have different layouts. The preview component cannot select a layout,
because it does not know which view contains the field.

The renderer knows the address. `ViewPage` and the dialog host render a view
from a resource, a view name, and args. The zone block knows the name of its
zone. None of them gives these values to the components below it.

We considered three alternatives.

- **Props on the preview component.** The preview gets `resource`, `view`,
  `args`, and `zone` as props. This solves the problem for one block only. A
  chart component, a fallback block, or a custom input of a host has the same
  problem, and each one then needs the same props.
- **A value in the initial data of the form.** The view resolver puts a marker
  in the initial data, and the preview reads it with `useFormInitial()`. The SDK
  checks the keys of the initial data against the input of the action. Thus the
  marker becomes a key of the action schema, although no control sends it.
- **One context for the address and the pending state.** `PendingContext`
  ([[0186]]) has providers in the same locations. But the pending flag changes
  at the start and at the end of each request, and the address changes only on
  navigation. React renders each reader of a context again when the value of the
  context changes. One context makes each reader of the address render again for
  each request.

## Decision

### The renderer provides the address of the nearest view

`@backlit/ui` adds `ViewAddressContext`. Its value is the view address of the
glossary, plus the zone: `ViewAddress & { zone?: string }`.

- `ViewPage` provides the address of the view that it renders. The dialog host
  draws its view with `ViewPage`, so a view in a dialog or a drawer provides its
  own address with no more code.
- The zone block provides the address of its view, plus the name of its zone.
  The zone node already has the resource, the view, and the args.

The nearest provider applies. A form in a drawer reads the address of the view
in the drawer, not the address of the page below the drawer.

Each provider gives a memoized value. The value gets a new identity only when
the resource, the view, an arg, or the zone changes.

### A host component reads it with one hook

```ts
export function useViewAddress(): (ViewAddress & { zone?: string }) | undefined;
```

The hook returns `undefined` outside a view, in the same manner as
`useFormInitial()`. It does not throw, because a host can use one component
inside a view and outside a view.

The hook is for each host component, not only for the Markdown preview. The
props of `MarkdownPreviewComponent` stay `{ source: string }`.

### The address context is separate from the pending context

`ViewAddressContext` has its own provider component. `PendingContext`,
`PendingScope`, and the decisions of [[0186]] do not change. The two contexts
change at different rates, and a component reads only the one that it needs.

### The protocol does not change

The client already has each value, because it made the request with them. No
node and no builder changes ([[0002]]).

## Consequences

- A host component selects its behaviour from its location. The newsletter demo
  draws the confirmation email layout when the resource is
  `confirmation_settings`, and the newsletter layout for each other resource.
- A host component that reads the address depends on the names of resources and
  views. When a name changes, the component must change too. TypeScript does not
  find this, because the address is strings.
- A form in an action dialog has no view of its own, and thus it reads the
  address of the view that contains the trigger. The address of the action is
  more exact for that case. This decision does not add a hook for it, because no
  present case needs it.
- The zone block and `ViewPage` each get one more provider in their tree. A
  provider adds no element to the document.
