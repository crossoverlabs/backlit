# 0073. A table footer is a label and values under named columns

- Status: Accepted
- Date: 2026-07-29

## Context

[[0069]] left emphasis within a list open, and [[0072]] left it open again: an order's
`Subtotal / Shipping / Tax / Total` had to be a datalist sitting *beside* the table it summarised,
because nothing could say the two were related. That is wrong twice over — the totals read as a
second, unconnected list, and the figures do not line up under the column they belong to.

The relationship was never emphasis. A subtotal is the **sum of the lines above it**, which is
structure, and a footer is what names that structure. HTML has had `tfoot` for this for thirty
years and it means summary rather than position.

The shape that does not work is the obvious one. A footer as a single label-and-value pair covers a
subtotal and nothing else: a real invoice puts a count under the quantity column and money under the
total column on the same line, and a stock report puts figures under three columns at once. So a
footer line has to name *which columns* its values sit under.

That immediately raises the question this record exists to answer: how far does the label reach? A
line carrying only a total spans everything before the total column; a line carrying a unit price
and a total spans one fewer. Stating that as a span would be counting columns in the payload, which
is a screen named in the protocol.

## Decision

**A footer line is a label and values keyed by the columns they belong under**, sitting beside the
rows rather than inside `meta`, because it is a second set of data described by the same columns:

```ts
export type TableNode = {
  kind: 'table'
  meta: { columns: Field[] }
  data: Record<string, unknown>[]
  footer?: { label: string; values: Record<string, unknown> }[]
}
```

**The span is derived, never stated.** The label occupies the columns before the earliest one the
line names. Name the last column and it spans everything in front of it; name a middle column too
and it spans one fewer. The author says which columns carry values — which is meaning — and whatever
draws the table works out the rest. Nothing on the wire counts a column or spans one.

**The values are described by the columns, so they get everything the rows get.** A subtotal under a
currency column formats as currency, aligns right with the figures above it, and runs through the
same per-kind conversion ([[0015]], [[0019]]) — because it is the same field. No second formatting
path appears.

**The column names are checked while the code is written.** The builder carries them in its type, so
only names the table actually has compile:

```ts
table()
  .setColumns(lineItemColumns)          // item | quantity | unitPrice | lineTotal
  .withFooter([
    { label: 'Subtotal', values: { lineTotal: order.subtotal } },
    { label: 'Total', values: { quantity: order.items, lineTotal: order.total } },
  ])
```

**Two things throw rather than degrade** ([[0029]]), and the line between them and a defect is
whether the author wrote something impossible or the data was thin:

- Naming a column the table does not have is a typo. It cannot be a missing value, because a value
  left undefined already says that and shows as empty.
- Naming the *first* column leaves the label nowhere to sit. There is no sensible rendering, so it
  is refused rather than silently dropping the label.

## Consequences

- **The floating totals list is gone.** An order's totals are the footer of the table they summarise,
  which is what they always were; the record page loses a panel and gains a relationship.
- **A defect in a footer value is still a defect.** A figure that will not convert is left out and
  reported like any other, so bad data thins the footer rather than failing the page. Only the two
  authoring mistakes above are fatal.
- **`setColumns` now takes field builders rather than anything node-shaped.** It always did in
  practice — a host adding a kind has to satisfy the field-builder contract anyway — and this is what
  lets the names reach the footer's type.
- **The aggregate row this was half-designed for arrives for free.** `Σ quantity = 50` under the
  quantity column is the same node with a different set of names, and needed nothing extra.

## What this does not settle

**The sum against its components.** `Total` still looks exactly like `Subtotal`. A footer as a whole
reads heavier than the body because summarising is what a footer means, but distinguishing the sum
from the parts that make it is a separate statement and there is still no good way to say it. A flag
naming one line as the total of the others is the candidate — not "draw this bold" but "this totals
the lines above" — and it waits until a second screen wants it, so that it can be told apart from
`prominent` wearing a better name.

**Whether a footer may span a group column.** A group field ([[0068]]) occupies one column, so
naming it works today; whether a footer value should ever address one of its *children* is a
question nothing has asked.
