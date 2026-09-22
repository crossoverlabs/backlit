# 0194. Translate parsed state through a group callback

- Status: Accepted; extends [[0141]] and [[0125]]
- Date: 2026-09-22

## Context

`ctx.parse(view)` gives a resolver the applied state of each atom: the filter
values, the sorts, and the page ([[0141]]). The resolver then changes that state
into a query. Each app writes this change again for each list. The newsletter demo
has it in a repository method with a spread of optional keys at the call site. The
CRM demo grew helpers for the sort order, the offset, and the search pattern, and
has four hand-written branches for two date ranges.

The change has three parts, and each part has the same shape in each app:

1. A filter value becomes a predicate. A text filter becomes a search over some
   columns. A select filter becomes a `where in`. A date range becomes two bounds.
2. A sort list becomes an order, with a tie breaker so a page boundary cannot repeat
   or drop a row.
3. A page becomes a limit and an offset.

The SDK does not depend on a data adapter. It cannot know a column, a join, or a
query type. Only the author knows them. But the SDK owns the parsed state, so it can
own the moment the change runs.

A callback for each filter was considered. It cannot see a sibling. A closed-on
range only means something when the stage filter holds a closed stage, and a
period can change how a search applies. The group knows its siblings.

## Decision

Each state atom that a query reads takes an optional callback at its definition. The
callback receives all parsed values of the atom and an accumulator, and returns the
accumulator.

```ts
const listFilters = defineFilters(
  [filters.text('search'), filters.select('stage', dealStage.options)],
  (values, where: Prisma.DealWhereInput) => ({
    ...where,
    ...(values.search && { OR: [{ reference: { contains: values.search } }] }),
    ...(values.stage && { stage: { in: values.stage } }),
  })
)
const listSorter = defineSorter({ columns: deals.pick('reference', 'stage') }, (sorts, orderBy: OrderBy[]) => [
  ...sorts.map(({ column, direction }) => ({ [column]: direction })),
  { id: 'asc' },
])
const listPaginator = definePaginator({ perPage: 25 }, (page, args: FindManyArgs) => ({
  ...args,
  skip: (page.page - 1) * page.perPage,
  take: page.perPage,
}))
```

- The callback is one for the atom, not one for each filter. It receives every value,
  with `undefined` for a filter that is not applied. The author does the checks and
  can read a sibling.
- The accumulator type comes from the annotation of the second parameter. The SDK
  never makes, copies, or reads an accumulator. A Prisma app passes a `where` object.
  A Kysely or Lucid app passes a query builder. A Drizzle app passes a condition
  expression. The SDK is the same for each.
- The callback returns the accumulator, or a wider object. `apply` returns what the
  callback returns. A flat query object then grows through the chain: the filters
  add their keys, and the paginator adds the page, and the end of the chain has the
  type the repository takes.
- The callback can declare more parameters after the accumulator. `apply` passes them
  through. This is how a value the module cannot hold, for example the signed-in
  user, reaches the translation.
- `ctx.parse(view)` gives, for each atom, the values and `apply`:

  ```ts
  const { filters, status, sorter, paginator } = ctx.parse(view)
  const where = filters.apply({})
  const rows = await prisma.deal.findMany(paginator.apply({ where: status.apply(where), orderBy: sorter.apply([]) }))
  ```

  `apply` calls the callback once with the values of the atom. An atom without a
  callback has no `apply`, and the type says so.

**The fork rule.** A list needs two queries: the rows and the count. Filters are
predicates and apply to both. The sorter and the paginator apply to the rows only.
The author applies the filters, forks, and applies the sorter and the paginator on
one side:

```
filters ──► fork ──► count
              └────► sorter ──► paginator ──► rows
```

The SDK does not fork and does not count. A fork is a spread for Prisma, `clone()`
for Lucid, a new builder for Kysely, and `$dynamic()` for Drizzle. A count is not
always a count: a cursor page, a `take + 1` for "has more", an estimate on a large
table, or no count for an infinite list. The paginator keeps `setPaginator(state,
{ total })`, and the author supplies `total`. A package for one ORM can compose the
rows and the count on top of this rule.

**Segment counts.** A segments atom is its own `defineFilters` group. Its per-value
counts apply the other groups and not itself. The page total applies each group.
Composition of groups gives both, so the SDK needs no rule for it.

**A filter that is not a predicate.** A period that scopes a chart, or a toggle that
selects a different query, sits in the same filter bar. The callback ignores it, and
the view reads it from the values. The author decides what becomes a predicate.

## Consequences

- `defineFilters`, `defineSorter`, and `definePaginator` take an optional callback as
  the second argument. The contract does not change. Nothing new goes on the wire.
- The result of `ctx.parse(view)` changes shape. Each atom gives `values` and, when
  the atom has a callback, `apply`. A resolver that reads `applied.search` reads
  `applied.values.search`. The three demo apps and the docs examples change.
- The change from state to query leaves the repository. What stays in a repository
  is the query itself and the domain reads that no state drives.
- An ORM package, if one is built, supplies default callbacks for a filter or a sort
  whose name is a column, and a rows-plus-count helper. The experiment on Prisma
  decides whether that earns a package or a docs recipe.
