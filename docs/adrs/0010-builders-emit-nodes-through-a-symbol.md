# 0010. Builders emit nodes through a `toNode` symbol

- Status: Accepted
- Date: 2026-07-17

## Context

The SDK is the authoring layer: type-safe builders a person chains to produce protocol
nodes. Two questions had to be settled before the first builder — what a builder *is*, and
how it hands over the node it describes.

## Decision

A builder is a class, not a factory returning an object of closures. It implements
`Nodeable<T>`, a one-method interface keyed by the `TO_NODE` symbol, and `[TO_NODE]()`
returns the protocol node.

The method is symbol-keyed so it stays off the fluent surface: `useLabel`, `useFormat` and
the rest are the authoring vocabulary, and conversion is not one of them. A builder is
constructed fresh per use — never shared across requests.

## Consequences

- `implements Nodeable<TextField>` checks conformance at the class, where a mismatch points
  at the builder rather than at some inferred call site.
- Prototype methods are allocated once, not per instance per method as closures would be.
  Fresh-per-request instances are cheap and, more importantly, correct: a shared builder
  mutated across `await` points would leak one request's state into another.
- `[TO_NODE]()` is slightly awkward to call, which is the point — it is machinery for the
  renderer boundary, not part of authoring.
- Every node-producing thing in the SDK is a `Nodeable`, so containers compose: a table
  converts its columns, a view converts its content, by calling `[TO_NODE]()` on each.
