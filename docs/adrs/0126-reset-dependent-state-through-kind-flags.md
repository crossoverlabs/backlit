# 0126. Reset dependent state through kind flags

- Status: Accepted; the reset rule for [[0123]]'s atoms; the delivery of
  the flags amended (2026-08-18)
- Date: 2026-08-16

## Context

A page number points into one result set. When a filter or a sort changes,
the result set changes, and the page number goes stale — the page must go
back to one. Production libraries agree on this behavior (TanStack Table's
`autoResetPageIndex`, mui-datatables, cursor pagination guides), and their
issue trackers show it returns wrong data when it is missing.

A rule that says "a filter change resets pagination" was rejected. It wires
one kind's name into another kind's behavior, and it breaks when an
extension adds a kind: a new search atom would not reset pagination, and a
new cursor atom would not be reset by filters. The dependency also points
the wrong way — filters know nothing about pagination; it is the paginator
whose state is valid only for one result set.

## Decision

Each atom kind declares two flags. They are independent — an axis, not an
enum, because an atom can hold neither role:

- `definesResult`: changing this atom's values changes the result set.
  True for filters and the sorter. A page number points into an ordered
  list, so reordering makes it stale.
- `dependsOnResult`: this atom's values are a position inside one result
  set. True for the paginator.

A presentation atom — column visibility, density — declares neither. No
built-in kind declares both.

One rule replaces every pairwise coupling: when a write changes the values
of an atom with `definesResult`, the same write removes the values of every
atom with `dependsOnResult` in the affected boundary. A zone write removes
the dependent sub-objects under that zone's name. A view-scope write
refreshes the whole view, so it removes the dependent groups whole.

The mechanics:

- Removal, not replacement. An absent key parses to the atom's empty shape
  ([[0123]]), so the reset lands on the default — page one — and never on
  a value the URL arrived with. TanStack's issue #6207 is the bug this
  avoids.
- One URL write. The changed value and the removals land together, so the
  back button restores both together, in one history entry.
- The rule is between atoms only. Fields inside one atom — a page size and
  a page number — are kept consistent by that atom's own control, which
  writes them together.
- The server's keyword registry ([[0124]]) records the flags per keyword,
  and the manifest serializes that table. The client removes keyword
  groups by flag and never knows a kind by name.

## Consequences

- Filters reset pagination, sorting resets pagination, and neither rule is
  written anywhere. A search atom from an extension resets a cursor atom
  from another extension with zero new rules.
- Sorting survives a filter change: a sort order is a preference, not a
  position, so `dependsOnResult` is false on the sorter.
- An instance-level flag override — a table that keeps its page across a
  sort — is possible later. No built-in needs it, so it does not exist.
- The manifest grows the keyword table. Until it does, the client can hold
  the three built-in flags; the table replaces that the moment an
  extension kind ships.

## Amendment (2026-08-18)

The flags do not travel through the manifest, and the client holds no
built-in set. Each state node carries its atom's identity — the keyword
and the two flags ([[0141]]) — and the client applies the rule through the
search params synchronizer:

- Every rendered state control registers itself with the synchronizer for
  as long as it is mounted: its keyword, its zone, its flags off the node.
- Every state write goes through the synchronizer, never straight to the
  host adapter. The provider captures the adapter's write half inside the
  synchronizer, so no other door exists.
- On a write from a registrant that defines the result, the synchronizer
  removes the keyword groups of the registrants that depend on the result
  in the affected boundary, folded into the same write. One history entry,
  as before.

The client still never knows a kind by name, and an extension kind
participates with zero client changes — its node carries its identity like
every other.
