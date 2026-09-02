# 0153. Repeat one run of fields, with the key and limits on the block

- Status: Accepted; builds on [[0147]]
- Date: 2026-09-02

## Context

[[0147]] decided that a repeater is a form block with a key and a row
template, that rows submit as an array at that key, that a condition inside a
row reads the row, and that the client builds on `useFieldArray`. It left
open what a row can hold, how the row fields are authored, whether the block
carries limits, how rows are seeded, and how a row's position reaches the
client's condition evaluation.

## Decision

### A row is one run of fields

A row holds fields, with peers and roles, and nothing else. There is no slot
of blocks inside a row: the repeater draws the row's frame itself, and a
panel or a section inside a row has no use. The node is therefore a
form-fields node with a key and row configuration:

```ts
type FormRepeaterNode = Revealed & {
  kind: "form-repeater";
  name: string;
  fields: Field[];
  roles?: Partial<Record<string, FieldRole>>;
  peers?: string[][];
  add?: { label: string };
  remove?: { label: string };
  rowTitle?: string;
  limits?: { min?: number; max?: number };
};
```

The row count is not on the node. It comes from the initial values, or from
`limits.min` when they hold none.

### The fields arrive with the key

`form.repeater(key, fields)` takes the row fields as its second argument.
There is no separate `fields()` call on the repeater, because the fields
cannot move anywhere else. The key must hold an array of objects in the action
input, optional or not, and the fields are checked against the array's element
type the way `form.fields()` checks against the input.

A row condition needs the row's composer before the fields exist, so the
second argument can be a callback that receives it, the same shape a
quantifier uses:

```ts
form.repeater("lines", (row) => [
  fields.number("quantity"),
  fields.boolean("isGift"),
  fields.text("giftNote").revealWhen(row.when("isGift").equals(true)),
]);
```

Peers, roles, the add and remove wording, the row title, the limits, and
`revealWhen` are chained setters: they are configuration, not content. A
repeater has no `enableWhen`; only a field can be disabled ([[0152]]).

### Limits are client affordances

`limits.min` and `limits.max` travel on the node. The client seeds `min`
empty rows when the form opens with none at the key, and again after a clear
puts the initial rows back. The remove control stops at `min` and the add
control at `max`. `min` defaults to 0, so a repeater opens empty unless asked.
The action's schema is what validates the count; an error it places at the key
shows under the rows.

### Initial rows remap per row

The form remaps each initial row through the row template, the way it remaps
a top-level record, and reports a defect at the row path — `lines.2.shipsOn`.
An initial value at the key that is not an array is a defect; the key is left
off and the client seeds `min` rows.

### The row's path travels as a prop

The client renders each row with a `row` prop — the row's form path,
`lines.2` — passed through the field layout to the labelled input. Each
control registers under it. A condition inside the row subscribes to the row
object at that path and evaluates against that object, so its row-relative
paths are read directly, without a prefix. There is no React context for the
row: the repeater is the only thing that knows the row's position, and the
prop is the only thing that needs it.

### The condition check reaches into rows

The form resolves `lines.0.quantity` through the repeater's row template, and
a quantifier's array path must be a repeater key. A quantifier over a key
with no repeater, or a row path with no field in the template, throws
`E_CONDITION_PATH_WITHOUT_FIELD` at resolve ([[0152]]).

### Out of scope

Reordering rows, a repeater inside a row, a zone inside a row, and a
table-shaped row layout are not decided. Each is an addition to the same node.

## Consequences

- `form.repeater("lines", [...])` reads as one declaration, with the row
  fields next to the key.
- The client draws a row with the same layout as a field block. Nothing new
  draws a field.
- Row conditions evaluate against the row object, the same way a quantifier
  evaluates its child.
- Every condition path in a form, inside or outside a row, is checked at
  resolve.
- An edit form seeds rows from a `has` relation's records through initial
  data; the relation itself stays display-only ([[0130]]).
