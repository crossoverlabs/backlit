# 0072. Rename properties to datalist and declare peer rows

- Status: Accepted; renames and extends [[0069]]
- Date: 2026-07-29

## Context

The `properties` block is a list of labeled data values. It also needs to distinguish independent fields from fields that belong together.

## Decision

Rename the block and API from `properties` to `datalist`.

An independent field uses one label-and-value row. Authors can declare peer sets with `.rows()`:

```ts
datalist()
  .setFields(customers.pick("name", "email", "orders", "spent", "joinedAt"))
  .withData(customer)
  .rows(["name", "email"], ["orders", "spent"]);
```

```ts
meta: {
  fields: Field[]
  rows?: string[][]
}
```

A peer set states that fields belong together. It does not state a column count or fixed layout. The set appears at the position of its first field. A field outside all sets has its own row.

The renderer adapts each datalist to its container width, not only to the window width.

## Consequences

- All other decisions in [[0069]] remain in effect.
- `.rows()` groups properties for display but does not change data.
- `fields.group()` creates one composite value and is a different feature ([[0068]]).
- An unknown field name in `.rows()` is ignored during rendering.
- A field belongs to the first peer set that includes it.
- Form reuse of this design remains uncommitted.
