# 0070. Use panels for bounded content and sections for page regions

- Status: Accepted; changes the section rule in [[0057]]
- Date: 2026-07-29

## Context

Sections drew borders, and each block also drew its own visual container. Nested content then had duplicate borders. The model also could not define one bounded card that contained several blocks.

## Decision

A panel is one bounded and separately actionable unit. It is the main node that draws a visual container.

```ts
export type PanelNode = {
  kind: "panel";
  header?: {
    title: string;
    description?: string;
    icon?: string;
    badge?: { label: string; tone?: Tone };
  };
  footer?: { text: string; icon?: string };
  slots: { content: (Block | ZoneNode)[] };
};
```

A section organizes a page region and draws no border. Its title is optional. A section can contain another section.

Only a section divides into named regions ([[0071]]). A panel bounds content as one unit.

Other blocks do not draw their own border. Each block controls its required inner spacing. A widget group draws one bounded strip for the complete group, not one card for each widget.

Panel header and footer data are nested under their required text. Icon values are registry tokens. Badge tones are semantic theme values.

A callout can draw its own tinted visual container because visual distinction is its purpose.

## Consequences

- This record changes the section rule in [[0057]].
- A bare table has no border and normally sits in a panel.
- Nested blocks do not add duplicate borders.
- A panel inside a panel is permitted but is usually an authoring error.
- New purpose-specific blocks are valid when they describe meaning, not position.

## Open points

- Panel actions wait for the action node.
- Table totals use a table footer ([[0073]]), not panel footer text.
- This decision does not add layout positions to the protocol.
