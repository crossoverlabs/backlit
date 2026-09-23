# 0198. Read a record for its shape

- Status: Accepted; amends [[0084]] and [[0158]]
- Date: 2026-09-22

## Context

A block takes the records a resolver read. The SDK typed one record as
`Record<string, unknown>` and read a date value as a `Date`, an epoch number or
a string.

Both rules hold for a record that the resolver built by hand. Neither holds for
a record that an ORM gives:

- An ORM gives a row as an instance of its model class. A class type has no
  index signature, thus `Record<string, unknown>` refuses it. The refusal is
  not about the record: the SDK reads a value by the name that a field
  declares, and that read works for an instance as it works for a plain object.
- An ORM gives a date as the value of its date library. Lucid gives a Luxon
  `DateTime`, thus the remapper reported a defect for each date of each row.

A host could map each row to a plain object before it builds a block. That map
is written one time for each view, it repeats the names that the fields already
declare, and it is the reason a host gives for not using its own models.

## Decision

**A record is any object.** The row constraint of every block, every chart and
the breadcrumb is `RecordLike`, which is `object`. A field still checks the
record it was configured for ([[0197]]), thus a field of another resource is
still refused.

**One function reads a named value from a record.** `readRecordValue(record,
name)` is the one place that states why the read is safe: the name comes from a
declaration, never from the record.

**A date value is read for its shape.** A `Date`, an epoch number and a
parseable string are read as before. An object is read through the first date
method it carries: `toJSDate`, `toISOString`, `toISO`, then `toJSON`. What the
method gives is read again as a date, one time.

The order gives each library its most exact conversion: a Luxon `DateTime` has
all four methods and is read through `toJSDate`, which needs no parse.

**No date library is a dependency.** The SDK reads the methods and never
imports Luxon, Day.js, Moment or Temporal. A library that appears later needs
no change here if it carries one of the four methods.

## Consequences

- A host puts the rows of its ORM into a block. Lucid, Prisma and Drizzle rows
  are records, and no host writes a map that repeats its field names.
- A value that carries a date method and is not a date still reports a defect,
  because the method's result is read as a date.
- The SDK reads a record and never counts its keys, thus the internals that a
  model instance carries never travel to the wire. Only a declared field is
  read, and only a declared field is sent ([[0084]]).
- `Object.hasOwn` remains the test for a missing field. A model that answers a
  read through a proxy, as Lucid does, answers `false` to that test, so this
  decision alone does not make such a row show its values. That test is a
  separate decision.
