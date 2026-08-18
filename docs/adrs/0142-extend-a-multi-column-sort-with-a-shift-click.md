# 0142. Extend a multi-column sort with a Shift-click

- Status: Accepted; the interaction for the sort format of [[0125]]
- Date: 2026-08-18

## Context

The sort format carries multi-column priority from the start ([[0125]]),
and the server applies every column in order. The first UI was
single-column: a click replaced the whole sort value. A URL that arrived
with two columns lost its second column on any click, silently, and the UI
had no way to author a multi-column sort at all.

The major data grids share one interaction: AG Grid, TanStack Table, and
MUI Data Grid all replace on a plain click and extend on a modifier click,
with Shift as the common default.

## Decision

The header click follows that convention:

- A plain click replaces the whole sort with the clicked column, and
  cycles it: ascending, descending, cleared.
- A Shift-click extends: a new column joins at the end of the list, an
  applied column cycles in its place, and a cleared column leaves its
  place. The other columns keep their positions.
- When two or more columns apply, each sorted header shows its priority
  number beside its direction arrow.
- `aria-sort` sits on the header cell of the primary column only, as the
  ARIA specification requires.

The next value is computed from the applied list the URL holds ([[0141]]),
so an extending click preserves a sort that arrived by a shared link.

## Consequences

- The interaction matches what the data grids taught users.
- A plain click still replaces a multi-column sort with one column. That
  is the convention's own trade, and every grid above makes it.
- The write goes through the synchronizer ([[0126]]), so the page resets
  in the same history entry.
