# 0084. A remapper normalises, a renderer formats

- Status: Accepted; the related-record refusal retold over declared keys by [[0097]]
- Date: 2026-08-03

## Context

[[0015]] put coercion in the producer at emit and called each kind's wire encoding a
contract-level commitment. [[0019]] made coercion one global registry, with
`registerRemapper` open to any host. Both were written when every consumer of a wire value
was a display.

Forms add the first consumer that reads wire values back *into* controls. An edit form's
`initial` is seeded through the same remap a datalist runs — deliberately, since the record
page and the edit form are one fetch over one record, and [[0080]]'s "show me the details" /
"fill them into the form" pair is one zone producing either block. That closes a loop which
turns an unstated habit into a load-bearing invariant: whatever a remapper returns is no
longer only looked at — it lands inside an input and, from there, inside a submission. If
the number remapper returned `"$1,234"`, every table would look right and every edit form
would seed `"$1,234"` into the control and submit it. No second pathway exists to catch it.

So the question had to be asked directly: do display and input need different coercion?
The production systems say divergence is real. Filament gives a form field
`formatStateUsing` (record in) *and* `dehydrateStateUsing` (payload out), beside a table
column's own display `formatStateUsing` — three transforms. react-admin gives every input
`format`/`parse`, and its `DateInput` is the canonical case: the record holds an ISO
datetime, the HTML control demands `yyyy-MM-dd`, and the naive conversion shows yesterday's
date in Honolulu. But in both systems the *record value stays canonical* and the divergence
lives at the control — and the two-directional per-field hooks have bred their own bug
class, with Filament's dehydrate silently skipped in filter schemas and repeaters
dehydrating a mix of transformed and raw rows.

## Decision

**A remapper's output is the kind's canonical wire value. It normalises representation and
never presentation.** `"1234.50"` from a string-typed driver becomes `1234.5`; a `Date`
becomes an ISO string; `'Y'` becomes `true`. Never `"$1,234"`, never `"15%"`, never
"3 days ago". The wire carries the canonical value with the field's hints beside it, and
everything presentational — symbols, grouping, percent scaling, relative time, masking — is
made of ink at paint, by the renderer, off those hints ([[0002]]).

**Display and input may diverge only at the renderer**, the last inch, where divergence is
free: a display primitive paints `"$1,234"` and an input holds `1234.5`, both reading the
same wire value. This is what makes one remapper registry serve every block, form blocks
included, and what lets `initial` seed through the exact coercion every other node runs.

**When a canonical shape is itself wrong for a semantic, the answer is a new kind, not a
formatted variant.** A date-only value shifting a day through `toISOString()` is not fixed
by a prettier date remapper; it is why `calendarDate` exists as its own kind with its own
encoding. The axis of divergence is the kind vocabulary, never a display/input fork of one
kind.

**The outbound direction is not the remapper's either.** Input-to-payload transforms — a
percent edited as `15` but stored as `0.15`, a file control submitting an upload token —
belong to the action's schema, which already owns what may be submitted ([[0083]]). The
SDK coerces one direction: adapter to wire. Owning both directions per field is exactly
where Filament's dehydrate bugs live, and Backlit is structurally not exposed to them.

## Consequences

- **The invariant must be stated at the override point.** `registerRemapper` lets a host
  replace any kind's conversion, and a host that registers a formatting remapper — "just
  make dates pretty" — breaks every form over that kind, silently, at a distance. The
  remapper docs say normalise-never-format where the override is written.
- **A machine consumer needs no renderer.** The plain-JSON and MCP consumers from
  `shaping.md` get `1234.5` and `format: 'currency'`, which is the machine-preferred
  reading; a renderer-less consumer that wants prose does its own painting.
- **Every renderer repeats formatting.** Web, mobile and any future surface each carry
  their own `Intl` calls. That is [[0015]]'s trade taken knowingly: presentation is
  per-surface by nature, and the alternative — presentation on the wire — was just shown
  to poison inputs.
- **`remapFormInput` exists beside `remapData`.** Same registry, form reading rules: the
  object is legitimately partial, a group is read nested at its own key because a group
  submits nested ([[0086]]), and an undeclared key passes through as payload rather than
  display. One conversion vocabulary, two reading shapes.
