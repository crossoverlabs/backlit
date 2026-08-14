# 0121. Break resource reference cycles with a view annotation

- Status: Accepted
- Date: 2026-08-14

## Context

Two resources can reference each other. In the demo store, an order field links to the
customer detail view, and the customer detail view picks fields off the orders resource.
TypeScript cannot infer types across this cycle. The const declarations fail with TS7022,
the resolver callbacks fail with TS7024, and every type in both modules becomes `any`.
ADR 0014 requires strict authoring types, so this failure must have a documented fix.

A probe with two minimal modules showed where the cycle runs:

- The cycle runs through the view. `linkTo` keeps the view's type, and the view's
  inferred type comes from a call whose resolver callback needs the other module.
- The resource const is never part of a type cycle. `fields.ref` checks `displayKey`
  against the target resource's field names at the call site, and the returned builder
  type drops the target.
- An annotation on the resource, written as `Resource<Name, typeof fieldsConst>`, cannot
  break a cycle. The `typeof` points back into the same inference and fails with TS2502.

## Decision

Break a reference cycle with one explicit type annotation on the cross-referenced view:

```ts
export const customerDetail: ViewDefinition<'customers', 'detail', readonly ['id']> =
  customers.view('detail', { params: ['id'] }, async (ctx, view) => { ... })
```

Do not annotate the resource. The resource does not need an annotation, and the
`typeof` form cannot work.

A second rule applies at the value level. Read the other module only inside a thunk or
a resolver. A dereference at module scope, such as a `pick` call in a field list, fails
at load time when the other module loads first.

## Consequences

- One annotation dissolves the whole cycle. No other declaration in either module
  needs one.
- Types stay strong. Inside the cycle, `pick` still rejects unknown names with the full
  literal union, and `displayKey` is still checked against the target's field names.
- The annotation loses nothing. The type parameters of `ViewDefinition` do not include
  the resolver's return type.
- A cross-referenced view that declares filters needs its filter tuple in the fourth
  type parameter. Link targets are usually detail views, which rarely declare filters.
