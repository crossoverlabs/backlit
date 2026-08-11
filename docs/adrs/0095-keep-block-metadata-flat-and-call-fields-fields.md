# 0095. Keep block metadata flat and call fields fields

- Status: Accepted; updates nodes created before the glossary
- Date: 2026-08-04

## Context

Blocks used several names and nesting patterns for the same concepts. Field lists appeared as columns, fields, and top-level properties. Titles, descriptions, badges, and footnotes also used different nesting.

## Decision

Use flat metadata properties on blocks:

- `title`
- `description`
- `badge`
- `footnote`
- optional `<value>Icon` properties
- `badgeTone`

Remove panel `header` and `footer` objects and the nested stat description. The renderer shows the values that exist.

Every field-bearing block uses `fields`. Use `field` in footer keys and error names. Do not use `column` as a protocol property name.

Use `peers: string[][]` for horizontal semantic field groups in datalists and form fields. Table footers keep their own footer-row type.

Remove the `meta` object. Protocol-owned properties stay directly on the node. Author-chosen keys remain nested inside `data`, `initial`, and value maps.

## Consequences

- New field-bearing blocks use one naming rule.
- Rename `setColumns` to `setFields`.
- Rename `.rows()` to `.peers()`.
- Replace `useHeader` with individual value setters.
- Rename `E_UNKNOWN_FOOTER_COLUMN` to `E_UNKNOWN_FOOTER_FIELD`.
