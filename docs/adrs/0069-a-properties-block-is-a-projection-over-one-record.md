# 0069. A properties block is a keyed projection over one record

- Status: Accepted; supersedes [[0027]]; renamed and extended by [[0072]] (2026-07-29)
- Date: 2026-07-28

## Context

[[0027]] settled that a detail view is a form in read mode: one vocabulary, one set of section-and-row
nodes, differing on a read/write axis, with a row's value polymorphic across a displayed field, an
input control and an action.

The premise does not hold. **Display and input never reach parity in either direction.** A displayed
enum is a badge; an input enum is a select with a search box. A displayed relation is a link to a
record; an input relation is a picker that has to fetch candidates. A displayed secret is masked; an
input secret is a field you can type into. Neither side is the other with a flag turned off, and a
node whose value switches meaning on a mode is a node that has to be read twice to be understood.

The renderer already agreed and nobody noticed. `PrimitiveTarget` is `'display' | 'input'` and it
keys *separate components* — `enumDisplay` and `enumInput` are two entries in
`FieldPrimitiveRegistry`, not one component reading a prop. Filament, which shares more machinery
between forms and read-only views than most, made the same split: its entries are a different class
hierarchy from its inputs, while the layout components are shared.

So the part of [[0027]] worth keeping is the part about *fields*, and the part to withdraw is the
part about *nodes*. The field is the shared declaration; the block that shows it is not.

## Decision

**A properties block is a projection of declared fields over one record.**

```ts
export type PropertiesNode = {
  kind: 'properties'
  meta: { fields: Field[] }
  data: Record<string, unknown>
}
```

It is the table's own shape with cardinality swapped, which is the point rather than a coincidence:
the field kinds, the per-kind coercion ([[0015]], [[0019]]), the defect side-channel ([[0017]]), the
display registry ([[0020]]) and `resource.pick()` all carry over with nothing new to learn. `data` is
a bare record rather than an array of one, because a one-element array is a shape that also admits
zero and two ([[0029]]).

**It is a block, not a container: no slot, terminal in a walk.** The steelman for a slot is a
property whose value is a whole block — a mini table of applied discounts. Every time that is
written out it reads better as its own section, because a thing large enough to be a block is large
enough to deserve a heading. Against that, a slot would make properties a container by [[0055]], and
a container's slot is authored, so [[0056]] would then admit a zone inside a key-value row — a
refresh boundary around one line of a record, which is as meaningless as one inside a stat card
([[0058]]). The asymmetry settles it: adding a slot later is additive, removing one is a breaking
wire change, so the no-slot shape is the reversible choice while the case is hypothetical.

**It is keyed, not a list of pairs.** The tempting alternative is `items: { label, value }[]`, which
covers every case immediately and needs no synthetic keys. It is refused because the value degrades
to a producer-formatted string, taking with it the badge for an enum, the link for a relation, the
relative date, and a host's ability to restyle one kind everywhere at once. That is the trade
[[0058]] accepted for a stat's single figure and named as a cost; accepting it for every property on
every record page gives up the primitive tier.

**Rendering as label-and-value pairs is the renderer's, not the node's meaning.** The node says
*these fields of this record*. A web renderer draws a responsive two- or three-column grid of
labelled values; a mobile renderer draws a grouped list; an MCP renderer writes `Payment status:
Paid`. A node that literally meant "a list of pairs" would be naming a screen, which [[0025]]
refuses — and the columns a real properties card flows into are arrangement the author never
declares.

**An empty value keeps its row.** A missing value in a table cell is a blank the surrounding grid
explains. In a properties list it is a label beside a void, and a reader cannot tell "this customer
has no phone number" from "the join failed". The renderer draws a placeholder rather than nothing,
so the absence is visible as an absence. The wire is unchanged — an empty value is still `null`, as
every remapper already returns.

**The name is `properties`, and there is no read-only namespace.** Not `infolist`: in Filament that
names the whole read-only schema, which here is the view. Not `details`: it reads wrong on a page
holding three of them. And no `infolist.*` or `display.*` namespace over read-only blocks, because
the namespaces in this vocabulary group by *family* — a family is what a group's slot narrows to
([[0057]]) — and there will never be an `infolist-group`. "Read-only" is a context, and context is
not a grouping axis. `properties()` is a bare export beside `table()` and `section()`, and a
properties block on a dashboard is as legal as one on a record page.

## Consequences

- **[[0027]] is superseded, and no detail vocabulary forks from the form one** — because there is no
  form vocabulary yet to fork from. When the form block arrives it is a sibling of this one over the
  same fields, not a mode of it.
- **[[0027]]'s field group survives, relocated.** It is a field kind rather than a row shape
  ([[0068]]), which is what lets a table and a form have it without either asking.
- **A detail screen needs no new composition machinery.** A section's slot is already `Block[]`
  ([[0057]]), so a record page is a view of sections holding properties blocks, tables, widget
  groups and zones in document order. The block being added here is the leaf-listing one, which was
  the only piece missing.
- **A section holding `[properties, table, properties]` is how a mixed region is written.** An
  author who wants a stat between two property rows writes two properties blocks. This is cheap and
  it is the expected complaint; the alternative is a slot, and the paragraph above prices that.
- **The defect walk gains a second caller.** `rowIndex` is `0` for a properties block, which is
  honest under its existing definition — the position in the fetched rows, of which there is one.

## What this does not settle

**Emphasis within a list.** A totals card reads `Subtotal / Shipping / Taxes / Total`, and `Total`
is heavier. It genuinely belongs in that list, so splitting it into its own block to obtain weight
would be inventing structure to carry styling. The available answers are all bad: the renderer
emphasising the last row is a guess that breaks the moment a list ends with something else, and a
`prominent` flag is weight named in the protocol, which [[0057]] refuses by name. It is recorded as
open rather than resolved, because the case is real and no answer is yet good enough.

**Actions beside a value.** `Plan  Pro  [Upgrade]` and a settings list interleaving value rows with
action rows are both real, and neither is expressible. This waits for the action node rather than
being guessed at: if it needs a per-row wrapper, `meta` grows one then, and nothing here is spent.

**A collection rendered inline rather than as a data table.** An order's line items — thumbnail,
title, variant, price, no header row — is not a properties block and reads poorly as a table. It is
the repeatable shape, and it wants a record of its own with more than one screen behind it.

**A page split into columns.** [[0025]] refuses it and this record does not reopen it. A record page
whose summary panel sits beside its detail panel renders as one stacked column here, and the bespoke
version is [[0025]]'s custom block. Whether the distinction those panels draw is semantic rather
than positional is a question worth asking later, with evidence, and not from one screenshot.
