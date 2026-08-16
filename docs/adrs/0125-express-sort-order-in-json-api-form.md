# 0125. Express sort order in JSON:API form

- Status: Accepted; the sorter's value under its keyword from [[0124]]
- Date: 2026-08-15

## Context

The sorter atom ([[0123]]) needs one value format that can carry more than
one column, each with a direction and a priority. Three conventions exist in
the field: the JSON:API form (`sort=-created,title`), colon pairs
(`sort=created:desc`), and a split pair of parameters
(`sort=created&direction=desc`). The split pair cannot express more than one
column. The colon pairs have no specification behind them. The JSON:API form
has a published specification (jsonapi.org) and wide adoption.

## Decision

The sorter's value is one string in the JSON:API form, under the field `by`:

```
?s[by]=-created,title&s[orders][by]=name
```

- Columns are comma-separated. Position gives priority.
- A column is ascending. A column with a `-` prefix is descending.
- The whole sort state is one value. The parse always receives one string,
  never an array.

The definition declares the sortable columns:

- `defineSorter` takes the column list. The parse drops a column that the
  list does not hold.
- A column name must not start with `-` or contain a comma. The definition
  refuses such a name.
- The parsed shape is an ordered list of `{ column, direction }`.

## Consequences

- The ADR points to a specification, not to a preference.
- The format carries multi-column priority from the start. The table can
  begin with single-column header clicks and add multi-column sorting with
  no URL or server change.
- A second sorter in one scope renames its field ([[0124]]), for example
  `s[orders_by]`; the value format stays the same.
