# 0095. A block's metadata is flat, and every block declares fields

- Status: Accepted; reshapes nodes that predate the glossary
- Date: 2026-08-04

## Context

The glossary settlement (`docs/glossary.md`) found the block tier saying one thing four
ways: the same `Field[]` travelled as `meta.columns` on a table, `meta.fields` on a
datalist, and bare `fields` on form-fields — the last with no `meta` at all, breaking
[[0008]]'s own split. `rows` meant table data, layout peer-sets, and footer entries at
once. And a block's self-description was nested one way on the panel (`header` with
`title`, `description`, `icon`, `badge`; a separate `footer`), another way on the stat
(`description` as `{ text, icon }`), and flat everywhere else.

## Decision

**A block's metadata is flat, and the renderer decides where it sits.** The values are
`title`, `description`, `badge`, `footnote`, each with an optional companion icon named
`<value>Icon`, and `badge` with a `badgeTone`. The panel's `header` and `footer` objects
and the stat's nested `description` dissolve into the same flat keys. What the nesting
bought — a badge unwritable without a title — is given up knowingly; the renderer
renders what is present.

**Every block that declares fields declares them as `fields`.** A column is what a
renderer draws for a field on a table — rendering vocabulary, not a wire key. Footer
values key by field name.

**Peers are the layout grouping.** `peers: string[][]` on datalist and form-fields:
each set is one horizontal grouping, a field named in none stands alone. A table's
footer keeps its own vocabulary — a footer holding footer rows.

**`meta` dissolves; a node is flat.** The fence for author-chosen keys was never
`meta` — it is the value properties themselves (`data`, `initial`, a footer row's
`values`), where author keys live one level down. Every key directly on a node is
protocol-owned, so the bag bought grouping and nothing else; `fields` and `peers` sit
on the node. What survives of [[0008]] is the fence itself: author-chosen keys never
sit directly on a node.

## Consequences

- One rule replaces three per-block shapes; a new field-bearing block has nothing to
  decide about how its fields or metadata travel.
- Every builder setter follows: `setColumns` → `setFields`, `.rows()` → `.peers()`,
  `useHeader` → per-value setters.
- `E_UNKNOWN_FOOTER_COLUMN` becomes `E_UNKNOWN_FOOTER_FIELD`.
- The sweep is recorded in `docs/migration.md` and executed there, not here.
