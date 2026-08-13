# 0110. Hold search state as one flat object

- Status: Accepted; applies [[0023]] to filters; namespaces from [[0021]]
- Date: 2026-08-13

## Context

The URL is the single source of filter state ([[0023]]). The root zone uses
top-level values and each other zone uses its own namespace ([[0021]]). The
client and the server both read this state, so the two sides need one shape.

A shape with namespaced string keys was rejected: every consumer would parse
key strings. The shape must be parsed once at each boundary and read as plain
object access after that.

## Decision

The search state is one flat object, typed as `SearchParams` in the contract:

```ts
{ status: 'active', queue: { status: ['paid', 'pending'] } }
```

- A string or array value at the top level is a root value.
- An object value is one zone's group, under the zone's name.
- An array holds a repeated key's values, in URL order.

The rules:

- The full state travels on every request, zone partials included. One URL
  reproduces the complete page, and any binding parses at any point.
- Unknown keys pass through in both directions. The parse converts the
  format and does not validate. A write puts unknown keys back unchanged.
- A root filter must not use the name of a zone in its view. The server
  refuses the collision on every request.
- A key that arrives as both a scalar and a group keeps the group and drops
  the scalar.
- A key nested deeper than one level is an invalid state. It passes through
  as data, and the filter kinds ignore it when they parse.

## Consequences

- `ctx.parseFilters(binding)` and the client's namespace reads are object
  access, with no key parsing.
- Root values and zone names share the top level, which is what makes the
  collision rule necessary.
- Sort and page state can join the same shape later, under the same rules.
