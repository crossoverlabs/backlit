# 0119. Model field presentation with roles and variants

- Status: Accepted; amends [[0001]], [[0002]], [[0015]], [[0016]], [[0018]], [[0019]],
  [[0020]], [[0074]], [[0077]], [[0084]], [[0097]], and [[0099]]
- Date: 2026-08-14

## Context

A field kind states what a value means. It does not state every useful way to send and
render that value. The same text field can need its complete value in a display, an
editable value in a form, or an excerpt in a summary.

A block can also need a different representation for only one field. Wrapping a field
in block-specific data would duplicate the field structure. Letting each block replace
remappers would create several local rules for the same behavior.

A new representation is useful only when it changes the data that crosses the wire.
A compact layout, a print layout, or a cart layout does not meet this requirement. Its
block or renderer can arrange the existing data.

## Decision

Define a field presentation with these parts:

- A field kind defines what the value means.
- A role defines one reusable data requirement and rendering use.
- A variant selects one optional behavior inside a role and field-kind pair.

The protocol has an open `FieldRoleRegistry`. Each role maps the field kinds that it
supports to their accepted variants. Omit a kind when the role does not support it. Use
`never` when the role supports a kind but has no variants.

A field carries optional properties such as `displayVariant`, `inputVariant`, and
`summaryVariant`. A block carries optional role selections keyed by field name. A field
without a selection uses the block's default role. A table and datalist use `display`.
A form field block uses `input`.

The server registers one complete remapper map for each role with
`remappers.registerRole`. It can replace selected entries with
`remappers.registerRemappers`. Blocks do not accept remapper overrides.

During production, the selected role and field kind select one remapper. If the main
role has no remapper for that kind, report a defect and use the block's `display` or
`input` fallback role. The node sends the selected role with the remapped value.

The frontend uses one field primitive for each supported role and field kind. Registry
keys join both names, such as `textDisplay`, `textInput`, and `textSummary`. A value
primitive receives the field and the exact remapped value. It does not receive the
source record. An input primitive receives the field and the form path.

An extension that adds a role must complete all these parts:

1. Add the role and its supported kind-to-variant map to `FieldRoleRegistry`.
2. Add each new variant registry to the applicable field kind.
3. Register a complete server remapper map for the role.
4. Add a frontend field primitive for each supported role and kind pair.
5. Select the role for applicable fields in a block.

A summary role is valid when it sends a smaller or different representation. For
example, text can send an excerpt and a `has` relation can send a count. A compact table
is not a role because the frontend can make the existing display compact. A cart is a
block because it is one product-specific composition, not a reusable field
representation.

## Consequences

- Extensions can add roles without changing the built-in field union.
- A block can select different roles for individual fields without wrapping them.
- One role and field kind have one process-wide remapping rule.
- Server remappers and frontend primitives use the same role and kind pair.
- A role must justify its protocol data shape before it adds frontend components.
- Layout and block-specific composition stay outside field roles.
