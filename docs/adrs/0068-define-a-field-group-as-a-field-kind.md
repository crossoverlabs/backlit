# 0068. Define a field group as a field kind

- Status: Accepted; builder configuration updated by [[0120]]
- Date: 2026-07-28

> [[0072]] renames the `properties` block in this record to `datalist`.

## Context

Several blocks need to show multiple fields as one semantic value. For example, an address has several source fields but is one displayed property. This grouping must not belong to only one block.

## Decision

Add `group` to the field-kind registry:

```ts
export type FieldBase = {
  key: string;
  label: string;
  description?: string;
};

export type GroupField = FieldBase & {
  kind: "group";
  fields: Field[];
};
```

Every block that accepts `Field[]` can use a group. A group is primitive data, not a node slot. It cannot contain a zone.

The group label is required. It identifies the semantic value, such as `Address`, `Dimensions`, or `Name`. `description` belongs on `FieldBase` so all field uses can show it.

Source rows remain flat. During production, the group remapper reads each child key and creates a nested object at the group key:

```ts
fields.group("shippingAddress", orders.pick("line1", "city"), {
  label: "Address",
});
```

The remapper adds a recursive `group` entry and remains complete for all field kinds.

## Consequences

- All complete field processing adds a recursive group case.
- A group reads child keys from the row instead of reading its own key.
- Tables, datalists, and future forms use the same group definition.
- A group column in a table is valid.
- Add the kind through one interface merge.
- Row actions remain deferred until the action node exists.

## Open points

- The renderer decides whether to show child labels for now.
- Nested groups are permitted but have no current use case.
- The renderer decides how to arrange group values.
