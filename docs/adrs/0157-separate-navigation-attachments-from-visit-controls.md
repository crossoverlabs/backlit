# 0157. Separate navigation attachments from visit controls

- Status: Accepted; changes the link parts of [[0097]], [[0128]], [[0130]],
  [[0133]], [[0138]], [[0139]], and [[0155]]
- Date: 2026-09-03

## Context

The old `linkTo` builder had two different jobs. It could attach navigation to
a field value or a table row. It could also define a standalone control in an
action bar.

These jobs do not have the same ownership. A navigation attachment does not
own content. A standalone control owns its text, icon, tooltip, and presence.
When one builder owns both jobs, `skip` has an unclear effect. It can remove a
standalone control, but it must not remove the field that it decorates.

A field display and its interaction are also independent. For example, an enum
can use the badge display variant and still lead to another view.

## Decision

Use two SDK builders for the two jobs.

`linkTo(view, args, options?)` creates a navigation attachment. It owns only the
view address, its args, and the stable opening mode. It has no text, icon,
tooltip, disabled state, or skip state.

A field owns an optional `link` beside its `displayVariant`:

```ts
fields.enum("status", statuses, {
  displayVariant: "badge",
  link: linkTo(orderDetail, (row) => [row.id]),
});
```

The renderer first renders the complete field display. It then wraps that
display in the link. The link does not change the field display. A table row
click also uses `linkTo` because the row already supplies the clickable
content.

`visitTo(view, args, presentation?)` creates a standalone navigation control.
It owns `text`, `icon`, `tooltip`, and `skip`. Action bars, table row actions,
and lookup create controls use it. The SDK resolves `skip` before it resolves
args. A skipped visit control does not travel on the wire.

`visitTo` accepts the view definition directly. It does not accept a thunk.
Authors call it inside a view resolver, after resource modules are initialized.
`linkTo` continues to accept a thunk because fields can declare links while
resource modules are initialized.

The protocol uses `kind: 'link'` for a navigation attachment and `kind: 'visit'`
for a standalone visit control. They share the view address fields, but they do
not share a protocol identity. A consumer can use the kind to know if the target
decorates existing content or defines a control.

The target registry keeps a link and a visit as separate entries, even when
they have the same view address. One entry cannot have two different meanings.

The opening mode is a stable address field. `linkTo` accepts it in its options.
For convenience, a static `visitTo` presentation can also contain `mode`; the
SDK moves it to the address when it builds the node. A presentation callback
cannot set the mode.

## Consequences

- A display variant can be a link without becoming a link variant.
- A field owns its label and other field presentation.
- `linkTo` cannot remove or disable the content that it decorates.
- `visitTo` can skip a standalone control without an incomplete-args state.
- Missing args on either active target are an authoring error.
- Target registries still hoist only stable fields.
- Consumers do not need placement data to tell a link from a visit control.
