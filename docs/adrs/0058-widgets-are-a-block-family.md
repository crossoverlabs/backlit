# 0058. Widgets are a block family; a stat's chart is data, not a slot

- Status: Accepted
- Date: 2026-07-27

## Context

A dashboard is mostly small, self-contained figures — a total, a count, a rate, each with a label and
usually a trend. [[0026]] already calls a widget a block, but "widget" had no presence in the types,
and [[0057]] now needs one: a `widget-group` whose slot is `Widget[]` cannot be written unless
`Widget` is a real union.

The first widget is the stat, and it forces two questions that will be asked again of every widget
after it. Where does a widget sit in the tier vocabulary, and what happens when a widget wants to
show something that looks like another node — a stat with a sparkline being the immediate case?

## Decision

**A widget is a block with no slots.** It holds its own data and is terminal in a walk ([[0055]]).
The tier is unchanged from [[0026]]; what is added is that widgets form a *named family* within it,
declared as an augmentable registry in the same shape as field kinds ([[0018]]):

```ts
export interface Widgets { stat: StatWidget }
export type Widget = Widgets[keyof Widgets]

export interface Blocks extends Widgets { 'table': TableNode; 'widget-group': WidgetGroupNode }
export type Block = Blocks[keyof Blocks]
```

`Blocks` extends `Widgets` rather than listing widget kinds among its own members. `keyof` picks up
inherited members, so a widget kind is declared once — in the family a group narrows its slot to —
and reaches every content slot from there. A host that merges one new kind gets it in both places at
once, and a lone stat may stand in a view's content without a group wrapping it.

The family is a **type-level fact, not a second registry**. The renderer keeps dispatching from one
block registry keyed by `kind`, with its own fallback ([[0020]], [[0031]]); nothing at runtime needs
to know which family a kind belongs to. `widgets.stat` is the authoring namespace over the family, a
macroable factory in the shape of `fields.*`, and `widgets.group` returns the container from
[[0057]].

**A stat's data points are data on the node, never a slot.** This is the load-bearing part. A slot
would make the stat a container by [[0055]]'s definition, and a container's slot is authored, so
[[0056]] would then permit a zone inside a stat card — a refresh boundary inside a figure, which is
meaningless. The points travel as values:

```ts
export type StatWidget = {
  kind: 'stat'
  title: string
  value: string
  icon?: string
  tone?: Tone
  description?: { text: string; icon?: string }
  points?: { values: number[]; label?: string }
}
```

`description` and `points` nest rather than flatten so that an icon with no text, and a label with no
values, are unrepresentable rather than caught late ([[0029]]).

Three parts of the shape are deliberately borrowed rather than invented, since each is a global
concern that the stat is merely the second consumer of:

- **Tone** is [[0053]]'s vocabulary, with the type promoted from `EnumTone` to a shared `Tone` in the
  contract. Tone was never an enum concern — it is presentation-by-meaning, and badges, alerts and
  timeline entries will want the same five names. [[0053]]'s decision stands unchanged; only the
  type's home moves. The stat carries one tone for the whole widget, and where the colour lands —
  value, badge, or sparkline stroke — is the renderer's.
- **Icon** is a token resolved by the client registry ([[0052]]), never a component or a glyph. The
  built-in registry gains UI-semantic tokens beside the existing domain ones; an unknown token
  resolves to no icon, as it already does.
- **The registry shape** is [[0018]]'s, so adding a widget kind is one interface merge rather than
  edits in the union, the renderer's node type and the block registry's key type.

**`value` is a pre-formatted string.** The producer has already resolved currency, locale and
rounding at the point it computed the number, and a stat's value is routinely something no format
enum expresses — `$1.2M`, `3.2k`, `98.4%`. The trade is real and is accepted here so it is not
reopened: the renderer cannot re-locale the figure or align decimals across a row beyond
`tabular-nums`, and this is a second formatting path alongside `NumberField`'s `format` ([[0001]]).

## Consequences

- A widget cannot contain a zone, and the reason is structural rather than a rule to remember: no
  slot, so nothing to put one in ([[0055]], [[0056]]). A stat that must refresh on its own is wrapped
  in a zone, as [[0021]] already requires of every block.
- The same argument decides every widget after the stat. A widget that wants to show a table, a
  chart or another widget shows it as data, or it is not a widget.
- Adding a widget kind touches one interface. `Widget`, `Block`, the view's content slot, the group's
  slot and the renderer's node type all follow from it.
- A chart widget arriving later inherits `points`' vocabulary or supersedes it. This record does not
  pre-build a series abstraction for a consumer that does not exist; the stat's sparkline is the
  stat's, and generalising it is a decision taken when there is a second caller.
- `Tone` becoming global is a rename with no wire change — the five names and their meanings are
  [[0053]]'s, and every existing enum option serialises identically.
- A pre-formatted value means a locale switch on the client cannot restyle figures already on the
  page; it requires a refetch. That is the cost of the trade above, stated so it is recognised rather
  than rediscovered.
