# 0073. Key table footer values by column

- Status: Accepted; field and metadata names amended by [[0095]]; role selection amended
  by [[0119]]
- Date: 2026-07-29

## Context

Totals and other aggregates belong to the table rows that they summarize. A separate datalist loses this relationship and does not align values with columns.

## Decision

Add footer lines to `TableNode`:

```ts
export type TableNode = {
  kind: "table";
  fields: Field[];
  roles?: Partial<Record<string, FieldRole>>;
  data: Record<string, unknown>[];
  footer?: { label: string; values: Record<string, unknown> }[];
};
```

Each value key identifies its table column. The renderer places the label before the earliest named value column. The protocol does not define spans.

Footer values use the same selected field roles as body values. The builder type checks
field names.

These authoring errors throw:

- A footer names a column that the table does not have.
- A footer names the first column, which leaves no place for the label.

Invalid runtime values use defect reporting and do not stop the table.

## Consequences

- Totals stay with the table that they summarize.
- Footer values keep normal field formatting and alignment.
- `setFields` uses field builders so its keys remain in the builder type.
- The same structure supports aggregate values under several columns.
- A distinct final-total style remains open.
