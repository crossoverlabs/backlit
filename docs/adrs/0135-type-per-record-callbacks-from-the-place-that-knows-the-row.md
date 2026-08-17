# 0135. Type per-record callbacks from the place that knows the row

- Status: Accepted; wires the typing [[0130]] and [[0134]] recorded
- Date: 2026-08-17

## Context

Per-record functions are how runtime values enter the system ([[0127]]):
target args, per-record configuration, presentation. Each one receives a
record, and before this wiring the author annotated it — or worked
untyped. An annotation restates what some other place already knows, it
drifts, and a wrong one reads the wrong record silently.

Two places know the row. A block that takes its data first knows its
rows ([[0134]]). A relation knows its target resource, whose declared
fields describe the related record ([[0130]]).

Two alternatives were rejected:

- **Open related records.** Typing a relation's callbacks as the derived
  record widened with `Record<string, unknown>` keeps ad-hoc query keys
  compiling as `unknown` reads — and a typo compiles the same way, which
  readmits the silent wrong-data class this design removed.
- **Rebinding `get` and `pick`.** Injecting the row type into the
  builders a resource hands out needs a per-kind type rewrite. The
  experiments showed it is unnecessary: inference flows from the
  constraint at the placement, through `configure`, into the callbacks —
  two levels deep — even for a builder whose own row is still unstated.

## Decision

The field contract carries the row: `FieldBuilderContract<Name, Value,
in Row>`, held by a function-position phantom so the check runs the
right way around, and equal to the record `VALUE_FOR` is called with —
the type-level and runtime rows are one parameter.

The two sources constrain their seams:

- **Data.** `table(rows)` and `datalist(record)` constrain `setFields`
  with their row type. A field reading a subset of the rows passes; a
  field configured for different rows is refused where field meets data;
  an unannotated callback written in the chain infers the rows.
- **Schema.** A relation's `display` is constrained by the target's
  derived record — each declared field's name mapped to the value its
  kind resolves to. The constraint reaches every display form: a field
  picked off the target, a standalone-minted one, and a display given
  through the relation's own `configure`, which carries the target
  record as a generic for that reason.

The schema source is strict: **the related resource is the source of
truth for a ref.** A display callback reads declared fields only, and a
query that feeds a relation speaks the schema's names. A value the
schema does not declare has one escape — declare the field — and none
per usage. When a value is invented at runtime, the linking is done at
runtime too: in a block, where the data anchors the type.

One variance rule keeps the bounds honest: a field whose `Row` is
`unknown` reads any row, and a bound whose `Row` is `never` accepts any
field. Values default to the first; every bound that must take any
field writes the second out.

## Consequences

- Callback annotations become unnecessary at both seams, with
  autocomplete from the real row; the demo deleted every one it had.
- A wrong key stops compiling instead of becoming a runtime defect, and
  the demo's queries renamed their invented keys to declared ones.
- Subset annotations remain legal — a field states only what it reads.
- Not covered, recorded as residuals: members of a hand-assembled
  `fields.group(...)` (only `resource.group` checks against the
  resource's record), a lookup's fields (its data arrives after the
  builder exists), and extension field kinds that do not thread the
  `Row` generic the way the built-ins do.
