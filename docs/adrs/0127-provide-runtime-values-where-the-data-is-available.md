# 0127. Provide runtime values where the data is available

- Status: Accepted; the source rule for [[0129]], [[0130]], [[0131]], and [[0132]]
- Date: 2026-08-17

## Context

Two mechanisms let a declaration point at data through a key. A link
target carries `argsKeys`, and the remap reads those keys off each record.
A currency variant carries `currencyKey`, and the remap reads the code off
the record. Both promise that some record, somewhere, later, has that key.

A key reference fails in two ways. A missing key is a runtime defect that
the type system cannot see. A colliding key is worse: when a key with the
same name holds a different meaning — an order row has an `id`, and a link
meant for a customer reads it — the link resolves with wrong data and no
defect fires. Nothing is missing, so no check can catch it.

Key references also depend on the shape of the source. Rows come from
joins, renames, and computed columns. A declared key map breaks when the
query changes, and the declaration is far from the query that broke it.

Every context that needs a runtime value already has the data. A view
resolver runs per request and fetches its own records. A table holds its
rows before it emits. A form receives its initial values from the resolver
that fetched them. The key reference re-derives data that the server
already had.

## Decision

A declaration carries schema and presentation only. No property of a
declaration names a key of a record.

A runtime value enters the system at one of two points:

- **Resolver scope.** The resolver computes the value once and passes it
  as a plain value. Example: a currency code read from a fetched parent
  order.
- **A per-record function.** The author supplies a function; the emit
  path calls it with the record ([[0131]]). Example: target args built
  from row values, a currency code that differs per row.

Both points give the type system a value to check instead of a promise to
trust. A per-record function is ordinary TypeScript over the row type.

The key-reference properties are removed: `argsKeys` on link targets and
`currencyKey` on the currency variant.

One mechanism stays, and it is not a key reference in the sense above:
lookup `pick` and `fill` keys. The looked-up record exists only on the
client, at interaction time. No server code ever holds it, so a key is
the only possible reference to it.

## Consequences

- A wrong-source value is hard to express. `row.customerId` is a typed
  value from a known row; a colliding key on an unrelated record has no
  syntax that reaches it.
- Values from several sources need no mapping layer. Args that mix a
  parent id from resolver scope with a row id are one expression.
- The wire carries resolved values. The registry split ([[0129]]) and the
  value split ([[0132]]) describe where they land.
- `remapLinkTarget` and the `argsKeys` wire property go away. The
  currency variant union collapses to one property ([[0132]]).
- Defect reporting keeps one job: value conversion. Reference resolution
  no longer exists, so it can no longer fail.
