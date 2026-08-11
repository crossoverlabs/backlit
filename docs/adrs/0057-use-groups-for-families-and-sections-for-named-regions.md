# 0057. Use groups for families and sections for named regions

- Status: Accepted; section rule changed by [[0070]] and panel group rejected by [[0071]] (2026-07-29)
- Date: 2026-07-27

## Context

A container can identify a set of related nodes or a named region. One node must not combine these different purposes.

## Decision

A group contains one node family and has no title. For example, `widget-group` contains `Widget[]`. The renderer selects its arrangement. The group has no layout properties.

A section names a region. It has a required `title`, an optional `description`, and a `Block[]` content slot. It can contain different block kinds in document order.

```ts
export type SectionNode = {
  kind: "section";
  title: string;
  description?: string;
  slots: { content: Block[] };
};

export type WidgetGroupNode = {
  kind: "widget-group";
  slots: { content: Widget[] };
};
```

Define at most one group for each node family. Do not define groups for visual treatments.

## Consequences

- A widget group can tile widgets before a table in a section.
- A section can contain another section.
- The view content slot accepts `Block[]`.
- Filter groups are unnecessary because filters use one bar slot ([[0028]]).
- An unnamed mixed list uses its enclosing slot.

## Amendment (2026-07-29)

[[0070]] changes the section rule. See that record for current section structure.

[[0071]] rejects a panel group. Groups remain family-based, not visual-treatment-based.
