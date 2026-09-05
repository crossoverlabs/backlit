# 0162. Describe each item list row on its own

- Status: Accepted; the item list named by [[0161]]
- Date: 2026-09-05

## Context

A record list reads every row through one set of fields on the node ([[0159]]). Some
lists cannot be read that way. In a notifications feed one row is a lead assigned by an
agent, the next is an offer made by a contact, the next is a task the system says is
due. A value on the row, its kind, decides which fields draw it, which view it leads
to, and which controls it offers.

The record list could grow toward this one case at a time: a link whose view is chosen
per row, enum options resolved per row, a display variant chosen per row, a field kind
chosen per row at one position. Each addition is a rule of its own on the uniform
model, and the next feed needs the next one. A list whose rows are genuinely different
does not become uniform by adding rules; it becomes a uniform list with many exceptions.

The size of the difference does not decide. On one page the rows may differ at one
position; on the next page at four. Measuring that leads to the pile of exceptions
above. What decides is whether a value on the row chooses the fields.

## Decision

An item list carries rows that describe themselves. Nothing on the node describes a
row, and no row shares anything with another.

The choice between the two lists is one test:

- A **record list** when one set of fields, declared once, reads every row.
- An **item list** when a value on the row decides which fields draw it.

The record list does not grow per-row variation. A link whose view differs per row,
options that differ per row, or a kind that differs per row at one position are refused
on the record list. The author moves to the item list.

### Authoring

`list(rows)` builds a record list. `list(rows, (item, row) => { ... })` builds an item
list. The callback runs once per row with a fresh item and the row beside it. The item
has the record list's three per-row methods under the same names: `setFields`,
`onClick`, and `setActions`. The author branches on the row in plain code and the wire
carries the outcome ([[0133]]).

The field builders read their values from the row by name through `VALUE_FOR`, the
same as everywhere else ([[0131]]). A computed value such as a sentence is put on the
row before the list is built.

### Wire

The node is `item-list` with `density`, `pagination`, and `data`. It has no `fields`,
no `targets`, and no `sorting`. Sorting names fields the items do not share.

Each item holds, per position, entries of one field node beside its value:

```ts
type ListEntry = { field: Field; value: unknown };
```

The field node is the one its builder produced, unchanged. Its `name` and `label` do
no work on an item and travel anyway. Field semantics are not changed for a few bytes.

Each item carries its targets complete. `click` is the joined `LinkTarget`. `actions`
are joined `Target` objects, one per control: address, presentation, and for an action
its form node with this row's args, initial data, and submit label folded in. There is
no registry, no index, and no `$`-prefixed key. The SDK joins the two halves through
the same helper an action bar uses.

The positions and their limits are the record list's ([[0159]]). A position that
differs per row is not a different layout per row.

### Rendering

The item is the renderer's model. One body draws items through the five positions. The
item list hands its items to it as they arrive. The record list projects each row into
an item once, at the top of its block: each declared position takes its fields with the
row's values beside them, and the click and the actions are joined with the registry
members they reference ([[0129]]). Below that projection no mode exists. The field
primitives are unchanged.

The row actions menu takes joined targets. The table's menu keeps its signature and
joins first, so the table does not change.

## Consequences

- A feed whose rows differ in every way is one callback with one branch per kind. No
  rule on the record list is added for it, now or later.
- The wire repeats a field node on every row that uses it. An enum's options repeat
  per row. On a page of twenty-five rows this is a few kilobytes, and hoisting was
  rejected for it ([[0161]]).
- A row's field nodes and targets are readable on the row alone. A consumer of one item
  needs nothing from the node or from other items.
- The record list's own machinery, its registry and its `$click` and `$actions`,
  stays as it was. Only the renderer learned to project it.
- The timeline follows the same pair and the same test when it is added.
