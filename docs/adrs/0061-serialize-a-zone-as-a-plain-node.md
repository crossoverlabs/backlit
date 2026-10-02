# 0061. Serialize a zone as a plain node

- Status: Accepted; zone ID and node data changed by [[0208]] (2026-10-01)
- Date: 2026-07-27

## Context

[[0060]] makes a zone generic over its produced content in the SDK. Runtime protocol data cannot enforce a TypeScript generic. A zone still needs an identity in complete and partial responses.

## Decision

The protocol zone node is not generic:

```ts
export type ZoneNode = {
  kind: "zone";
  id: string;
  slots: { content: Block[] };
};
```

`ZoneBuilder<Produces>` enforces family restrictions during authoring. Protocol slots use plain unions:

```ts
ViewNode.slots.content:        (Block | ZoneNode)[]
SectionNode.slots.content:     (Block | ZoneNode)[]
WidgetGroupNode.slots.content: (Widget | ZoneNode)[]
ZoneNode.slots.content:        Block[]
```

`ZoneNode` is not a block. Therefore, a produced zone slot cannot contain another zone.

A zone node includes its stable `id`. A partial response uses it to identify the region to replace. Controls use it as their state namespace.

A zone node does not include filter, sort, or page state. The URL owns that state ([[0023]]). A control includes resolved display data that it needs.

## Consequences

- Runtime protocol data does not include TypeScript generics.
- SDK authoring is stricter than protocol parsing for family slots.
- A partial response is the zone node itself.
- Zones can have independent loading and error states.
- Filter declaration timing and the final producer API remain open.
