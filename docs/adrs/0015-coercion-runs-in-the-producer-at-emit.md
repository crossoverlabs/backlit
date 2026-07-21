# 0015. Coercion runs in the producer at emit

- Status: Accepted
- Date: 2026-07-17

## Context

Drivers hand back values in representations the wire does not want: `numeric` as a string,
booleans as `0`/`1`, dates as `Date` objects that JSON cannot carry. Something must
normalise them. The question is where — in each renderer, in each adapter, or in the
producer as it emits.

## Decision

Coercion happens in the producer, at the point it builds the payload — for the SDK, inside
the table's `[TO_NODE]()`, which is the one place holding both the declared columns and the
rows. The target representation for each field kind is a **contract-level wire encoding**:
normative prose in `@backlit/contract`, of which `@backlit/sdk` is the first implementation.

## Consequences

- The JSON is correct on its own terms, which the "plain JSON API" consumer from
  `shaping.md` depends on — it has no renderer in the loop to fix anything.
- One implementation per producer, not one per renderer (three dialects of "number") nor
  one per adapter (forty, each forced to learn the field vocabulary).
- Renderers get the opposite job: trust the wire, but never crash on it, and never
  "helpfully" re-coerce — a renderer that fixes values quietly reintroduces the dialects.
- The encoding is a public commitment. It is unwritten for now beyond the obvious cases;
  `date` (ISO 8601 vs epoch) and relational shape need deciding, and `number` through JS
  loses precision a driver returned a string to preserve. Open until written down.
- This is the same shape as [[0004]]: the contract states the rule, producers implement it.
- "Inside the table's `[TO_NODE]()`" named the first consumer, not the boundary. Every node
  that carries field data runs the same coercion, so it is a global producer primitive
  ([[0019]]), now lifted out of the table into `fields_remapper.ts`; the table calls it per
  value and keeps only its own record assembly.
