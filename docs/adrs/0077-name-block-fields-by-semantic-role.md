# 0077. Name block fields by semantic role

- Status: Accepted; row-view work completed by [[0093]] and generalized by [[0094]]
- Date: 2026-07-29

## Context

Tables and datalists use interchangeable field lists. A calendar has field roles that are not interchangeable. For example, only a date field can define the event start.

## Decision

Store each calendar role as a field property:

```ts
export type CalendarNode = {
  kind: "calendar";
  meta: {
    title: Field;
    start: DateField;
    end?: DateField;
    allDay?: BooleanField;
    status?: EnumField;
    range: { start: string; end: string };
    timeZone?: string;
  };
  data: Record<string, unknown>[];
};
```

This makes unknown field pointers impossible. It also lets TypeScript restrict roles, such as `start`, to a field kind.

The producer defines the calendar date range. Event data cannot define an empty month range. If no range exists, the renderer can use the event span as a fallback.

The optional `timeZone` defines how dates map to days. Without it, use the reader time zone.

The calendar is a terminal block. It contains only event display data.

## Consequences

- Blocks can use field lists or named field roles, based on their semantics.
- Narrow role types can exclude extension-defined date-like fields until widened.
- Calendar rows include only fields used to draw each event.
- Calendar values use normal remapping and defect reporting.
- Row navigation uses the later row-view design.
- Month navigation waits for query-state controls.
- Week and day calendar views remain open.
