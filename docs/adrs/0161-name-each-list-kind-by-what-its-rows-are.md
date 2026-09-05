# 0161. Name each list kind by what its rows are

- Status: Accepted; amends [[0159]]
- Date: 2026-09-05

## Context

[[0159]] added a list block with the kind `list`. Every row of that block is read
through the same fields, declared once on the node. The row is a record.

A list can also hold rows that share no fields. A feed of events is the usual case: one
row is a user who opened a ticket, the next is a bot that opened a pull request. The
rows differ in every position, in the kind of field at each position, in the links
inside the title, and in the actions they offer. No shared schema on the node can
describe them. Each row must carry its own description.

Both are lists. The visual component is the same. The rows reach it in two different
ways. With the kind `list` on the first, the second would need a qualified name, and a
reader of the wire would have to know that the plain name means one of the two.

## Decision

Neither kind owns the name `list`. Each kind names what its rows are:

| Kind          | Rows                                             |
| ------------- | ------------------------------------------------ |
| `record-list` | Records, read through the fields on the node.    |
| `item-list`   | Items, each carrying its own fields and targets. |

The block from [[0159]] is `record-list`. Its node is `RecordListNode`, its row is
`RecordListRow`, its fields are `RecordListFields`, and its builder is
`RecordListBuilder`. Nothing on the wire changes except the kind.

The qualifier comes first and is singular, the way `widget-group` is a group of widgets.
`list-records` would read as a child of a list, the way `form-fields` is a child of a
form.

The word "repeater" is not used. In Backlit a repeater is one run of form fields
repeated as a client-side array ([[0153]]). It names a mechanism, not what a block
holds.

The authoring function stays `list()` for both kinds. `list(rows)` builds a record
list. `list(rows, (item, row) => { ... })` builds an item list. The item list is
[[0162]].

The timeline follows the same pair when it is added: `record-timeline` and
`item-timeline`.

## Consequences

- The record list was added in the previous commit. The rename touches the contract,
  the SDK builder and its tests, the UI block and its tests, and the block registries.
  The CRM demo does not change. It calls `list()`.
- A reader of the wire knows from the kind alone how a list's rows are described. No
  second member is inspected.
- Every future block that shows many rows gets the same pair, in the same direction.
