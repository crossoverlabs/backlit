# 0008. `meta` configures a node; `data` is what was fetched

- Status: Accepted; the anticipated `rowActions`/`bulkActions`/`onClick` table-meta keys were never built and their names are now stale (glossary); the `meta` bag is dissolved by [[0095]] — what survives is the fence: author keys live only under `data`
- Date: 2026-07-17

## Context

`TableNode` splits into `meta` and `data`. Without a rule for the split, `meta` becomes a
junk drawer — and per `shaping.md` the table is about to grow filters, row actions, bulk
actions and an on-click action.

## Decision

`data` is only what was fetched from the database to display: the rows. It is an array of
rows, not a single row.

Everything else is `meta` — title, columns, and the filters, `rowActions`, `bulkActions`
and `onClick` that follow. Anything that configures the table is metadata, including
filter definitions and their applied values.

## Consequences

- New table configuration has an unambiguous home, decided in advance rather than per
  feature.
- The two halves are separable, which leaves room to cache or stream a node's description
  independently of its rows.
- Filters sit slightly awkwardly: the definition is plainly configuration, and the applied
  values are configuration by this rule too, even though they change per request. Worth
  revisiting only if something concrete breaks.
- `title` was one of the examples above and is no longer part of `meta`. [[0051]] gave the
  header to the view, and the field was removed once nothing set it; the rule the example
  illustrated is unchanged.
- The wording "what was fetched" has since narrowed. Coercion at emit ([[0015]]) rebuilds
  `data` from the declared columns and normalises each value, and defective cells are
  omitted ([[0017]]), so `data` is no longer literally the fetched rows — unlisted fetched
  keys are dropped and values are transformed. The split this ADR draws (meta configures,
  data carries rows) still holds; only "fetched" was too strong.
