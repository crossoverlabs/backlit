# 0016. The remapper is an exhaustive, kind-keyed, overridable object

- Status: Accepted
- Date: 2026-07-17

## Context

Coercion ([[0015]]) needs a home in the SDK. It must be total — every field kind covered,
so adding a kind cannot silently skip its coercion — and overridable, because the default
cannot know each adapter's quirks (epoch seconds vs milliseconds, `'Y'` for true), but the
person who owns the adapter does.

## Decision

The remapper is a plain object typed by a mapped type over `Field['kind']`, one method per
kind, each receiving its narrowed field. It is not a class: a class lets a subclass inherit
a default for a newly added kind, which is exactly the exhaustiveness a mapped type
enforces and inheritance defeats.

Overrides are taken as `Partial<Remapper>` and merged over the default, so an override names
only the kinds it changes. A method receives the raw value, `null` and `undefined`
included, and owns the empty-vs-defect decision in full. Only a missing key is withheld
from it — absence is the caller's concern, not the field's.

## Consequences

- Adding a field kind breaks the SDK's default remapper at compile time until its coercion
  is written. That break is the point.
- A user override has full power over every value it sees, including empty ones — and so
  must handle them: an override without a nullish guard can resurrect the plausible-wrong
  outcome [[0014]] warns against. The default is safe; the risk lives only in overrides.
- The caller distinguishes a missing key (`Object.hasOwn` is false) from a present empty
  value before dispatch, so "renamed column" and "empty cell" stay distinct.
- Compile-time exhaustiveness cannot fire across the augmentation boundary ([[0018]]): the
  SDK ships `defaultRemapper` typed as a total `Remapper` in its `.d.ts`, so a host that adds
  a kind does not break the SDK's default at its own compile. A kind reaching emit with no
  coercion throws with context instead ([[0019]]). The compile-time break still guards
  built-in kinds.
- `registerRemapper(kind, coerce)` sets a global default coercion for any kind, built-in or
  host-added, layered under the per-emit `Partial<Remapper>` override — global because an
  adapter quirk belongs to the data source, not one node ([[0019]]).
