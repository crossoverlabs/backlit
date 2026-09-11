# 0058. Define widgets as a block family

- Status: Accepted; amended by [[0172]]
- Date: 2026-07-27

## Context

A dashboard needs small, self-contained figures. Widget groups also need a real `Widget` union for their slot type.

## Decision

A widget is a block with no slots. It contains its own data and stops composition traversal.

Widgets use an augmentable type registry:

```ts
export interface Widgets {
  stat: StatWidget;
}
export type Widget = Widgets[keyof Widgets];

export interface Blocks extends Widgets {
  table: TableNode;
  "widget-group": WidgetGroupNode;
}
export type Block = Blocks[keyof Blocks];
```

This family is a type-level fact, not a second runtime registry. The block registry resolves all widget kinds. The `widgets.*` authoring namespace creates widget nodes and groups.

A stat stores chart points as data, not as a slot:

```ts
export type StatWidget = {
  kind: "stat";
  title: string;
  value: string;
  icon?: string;
  tone?: Tone;
  description?: { text: string; icon?: string };
  points?: { values: number[]; label?: string };
};
```

`Tone` is the shared semantic type from [[0053]]. `icon` is a registry token from [[0052]]. `value` is a string that the producer formats.

## Consequences

- A widget cannot contain a zone. Wrap the widget in a zone for independent refresh.
- Add a widget kind through one interface merge.
- A chart inside a widget is data unless a later decision creates a separate block.
- Client locale changes require a refetch for preformatted values.
- A general chart series abstraction waits for a second use case.
