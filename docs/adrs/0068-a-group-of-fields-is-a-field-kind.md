# 0068. A group of fields is a field kind, not a block's item wrapper

- Status: Accepted
- Date: 2026-07-28

> The block called `properties` throughout this record is now `datalist` ([[0072]]). Nothing else
> here changed with the name — a group is a field kind and reaches every block that takes fields.

## Context

[[0027]] described a field group as the way to say "three fields then two" semantically, without a
columns API. [[0057]] then predicted where it would land — "a `field-group` holding `Field[]` arrives
with the form block" — and dismissed a *details group* in the same breath, because [[0027]] made a
detail view a form in read mode and so the two were the same node under different names.

That dismissal rested entirely on [[0027]], which [[0069]] supersedes. The question therefore
arrives on its own terms, and it arrives from the read side rather than the write side: a properties
block showing an order's shipping address has to say that five columns are *one* property. An
address is not five properties that a renderer happens to stack; it is one property whose value has
five parts.

Two shapes were written before this one, and both are the obvious idea.

The first puts an item wrapper in the properties block's own `meta` — `{ label, description, fields
}`, one item per row, with more than one field meaning a composite. It works, and it is wrong for a
reason that is easy to miss while writing it: **grouping fields is not a properties concern.** A
table wants it, to put a customer's name over their email in one column. A form wants it, which is
what [[0027]] was reaching for. A card will want it. An item wrapper would scope a primitive every
field-taking block needs to the first block that asked, and each later block would grow its own
private copy of the same idea.

The second keeps `Field[]` flat and has the producer pre-compose the address into one string. That
is precisely the trade [[0058]] accepted for a stat's `value`, and [[0058]] states the cost: the
renderer cannot restyle, re-locale or re-lay-out a figure that arrived formatted. Paying it once for
a headline number is defensible. Paying it for every composite property on every record page gives
up the primitive tier, and with it the display registry, per-kind coercion, and a host's ability to
change how one kind looks everywhere at once ([[0018]], [[0020]]).

## Decision

**A group of fields is a field kind.** It sits in the `Fields` registry beside `text` and `enum`,
is built by `fields.group()`, and holds other fields:

```ts
export type FieldBase = {
  key: string
  label: string
  description?: string
}

export type GroupField = FieldBase & {
  kind: 'group'
  fields: Field[]
}
```

Because it is a field kind, every block that already accepts `Field[]` accepts it with no change of
its own. A table's columns, a properties block's fields and a future form's fields all get grouping
from one declaration, and the block that needed it first gets no say over the shape.

**A group is not a slot, and does not make its holder a container.** [[0055]] draws the container
line over *nodes that hold nodes*; fields are the primitive tier ([[0026]]), so an array of them in
`meta` is data. The table already proves this — `meta.columns` is `Field[]` and a table is terminal
in a walk. A group therefore cannot admit a zone, and a properties block holding groups stays
terminal for the same reason a stat holding `points` does ([[0058]], [[0056]]).

**`label` is required, so an unlabelled group is not expressible.** `FieldBase.label` is already
required and a group inherits it. This is not an accident worth working around: a group with no name
says only "put these together", which is arrangement, and [[0025]] refuses arrangement whether it
arrives as a `columns` property or as an anonymous wrapper. A group must name what the set *is* —
`Address`, `Dimensions`, `Name` — exactly as [[0057]] requires a section to name its region. The
constraint falls out of the type instead of being argued.

**`description` moves onto `FieldBase`.** A multi-part descriptor — a label with a line of helper
text under it — was the other thing an item wrapper was going to carry. On the field it serves the
properties row, a form's help text and a table header alike, and it is declared once with the field
rather than restated at every use site.

**The record arrives flat and the group's value is assembled at emit.** Grouping is decided where a
screen is composed, not where a resource is declared: `resource.pick()` hands back fields whose keys
are the columns the adapter already returns, and a view decides that five of them read as one
property. Requiring the producer to reshape its row to match that decision would put a display
choice into the query.

So the children are read from the row under their own keys, and what travels is an object at the
group's key:

```ts
fields.group('shippingAddress', orders.pick('line1', 'city')).useLabel('Address')

// row from the adapter          →  data on the wire
{ shipName: 'Jane',                 { shipName: 'Jane',
  line1: '12 Baker St',               shippingAddress: { line1: '12 Baker St', city: 'London' } }
  city: 'London' }
```

Nesting on the way out is what lets a renderer recurse the same way at every level — a record and a
field list, one level down — rather than knowing that some fields read from a parent's record.

**A group is a field kind in every respect, the remapper included.** [[0016]]'s map stays total over
`Field['kind']` and gains a `group` entry alongside the others. It is handed the row and builds the
object by converting each child against the child's own kind, which is the same work every other
entry does, one level down. No field type is narrowed and no member exists that cannot be called; an
earlier draft split the union into value-bearing and structural kinds and named the remainder, which
bought nothing and cost a second name for a contract type — the trade [[0064]] already refused.

## Consequences

- **Every exhaustive walk over fields gains a recursive case.** This is the real price of the
  record and is stated here so it is recognised rather than rediscovered. It is paid once, in the
  group's remapper and in the display registry, and bought back by every block that never has to
  think about grouping again.
- **A group is the one field whose value is not read at its own key.** The emit loop reads
  `row[field.key]` per field and reports a defect when the key is missing ([[0017]]); a group is
  handed the row instead, because its children are what read from it. That is the single structural
  fact anything walking fields has to know, and it is the reason a group needs no separate tier.
- **A group column in a table becomes expressible the moment this lands**, because `Field[]` is
  `Field[]` everywhere. Name over email in one column is a real pattern and this is a feature, but
  it arrives whether or not anyone asked for it, and the display registry needs an entry that
  recurses.
- **Adding the kind is one interface merge**, as [[0018]] intends. `Field`, every content slot's
  field list, the remapper's key set and the display registry's key set all follow from it.
- **Actions lose the home an item wrapper would have given them.** A row-level action beside a value
  reads wrong on a field, since the same field appears in tables and forms where the action does not
  apply. This is deferred rather than solved: when the action node exists, a block's `meta` may grow
  a place for it, and none of this record's work is spent, because grouping is wanted by tables and
  forms regardless of what actions turn out to need.

## What this does not say

Whether a group's children show their own labels is not settled. Stacking an address hides `City`
and `Postal code`; showing `20cm × 15cm × 5cm` under `Dimensions` probably wants them. It is left to
the renderer for now, and if it turns out to be a producer's decision, that is a later record with a
real case behind it rather than a knob added in advance.

Nor does this decide whether a group holds a group. It is structurally possible and nothing is
gained by forbidding it, so nothing does; there is no case for it yet either, and one arriving is
not evidence that the vocabulary was wrong.

Nor does it reopen how a group is drawn. Whether five address lines stack, wrap or join with commas
is a renderer's answer to one surface, and [[0025]] leaves it there. The node says these five fields
are one property called `Address`, which is meaning; everything after that is position.
