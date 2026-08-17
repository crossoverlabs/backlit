# 0134. Take the data first so callbacks know the row

- Status: Accepted; the authoring anchor for [[0127]]'s callbacks
- Date: 2026-08-17

## Context

Per-record functions are the way runtime values enter the system
([[0127]]): target args, per-record configuration, presentation. Each
one receives a record, and without a type for it the author annotates
every callback or works untyped.

The data-carrying blocks used to take their data late, through
`withData`, after the fields and the callbacks were already given. At
that point no callback can be typed, and a mistaken annotation is
checked against nothing.

A scope object that hands out typed accessors, and a proxy that reads
keys symbolically, were both rejected earlier: one invites per-row logic
into a callback, the other reads like per-row code but runs once.

## Decision

A block that renders data takes the data first:

```ts
table(orders).setFields(...).onRowClick(linkTo(orderDetail, (row) => [row.id]))
datalist(order).setFields(...)
```

`table(data)` and `datalist(record)` carry the row type in the builder's
type from the first chain call, so every callback the block accepts
infers its record parameter — no annotation, no ordering pitfall,
because there is no late `withData` to call in the wrong order. A lookup
keeps `withData`: its definition mints the builder before the query
runs, so its data cannot come first.

A type experiment confirmed the reach of the anchor: with the row type
on the builder, an unannotated callback parameter inside the chain
infers the row type, a structural-subset annotation passes, and a wrong
annotation fails where the field meets the data. Field builders are
authored outside the chain, so their `configure` callbacks are annotated
by the author; the same experiment showed the check at `setFields` can
verify those annotations against the block's row type through a
contravariant expected-record parameter on the field contract, recorded
here for when it is wired.

## Consequences

- Row-typed callbacks come free everywhere the block hands the author a
  record. The empty-data case takes an explicit generic:
  `table<Order>([])`.
- The convention is uniform: data first for every data-carrying block
  whose data exists at authoring time.
- Every `table().withData(...)` call site migrated; the method is gone.
