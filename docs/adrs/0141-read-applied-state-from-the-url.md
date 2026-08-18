# 0141. Read applied state from the URL

- Status: Accepted; one stance for the state nodes of [[0123]]; supersedes
  the resolved values on the table members
- Date: 2026-08-18

## Context

The mechanism had two stances and no recorded decision. The filters node
carried no values: the client read each control's value from the URL. The
table's `pagination` and `sorting` members carried resolved values — the
page and the applied sorts — filled at emit time by a second parse of the
URL through a made-up scope object. The second parse was a shortcut, not a
design: the resolver already held the values and did not pass them, and a
resolver that adjusts a value would disagree with the node silently.

## Decision

The client reads all applied state from the URL, the way filter controls
do. This rule applies to filters, sorting, pagination, and every state
kind that comes after.

A state node carries three things and no applied values:

1. The address: `resource`, `view`, `args`, `zone` — where a write goes.
2. The atom's identity: its `keyword` ([[0124]]) and its two result flags
   ([[0126]]). The identity travels on the node, wherever the node sits in
   the tree, so a control can register itself without knowing kinds by
   name.
3. What the URL cannot supply: configuration (`perPage`, the sortable
   `columns`) and server data (`total`). The sortable columns are authored
   as field declarations — `defineSorter` takes the fields and reads each
   name — so a sorter cannot name a field that does not exist, and a
   renamed field is a type error at the definition.

The client's reads follow the same rules the atom parses by: an invalid
page reads as page one, an undeclared sort column drops, the first entry
of a repeated column wins. The rules are pinned by tests on both sides.

## Consequences

- The `pagination` member loses `page`; the `sorting` member loses
  `applied`. Emit never parses the URL, and the fake scope object is gone.
- One stance for all state. A shared URL renders the same state on both
  sides, because both sides read the same string with the same rules.
- The client holds two small parses that mirror the server's. The specs
  keep them aligned.
