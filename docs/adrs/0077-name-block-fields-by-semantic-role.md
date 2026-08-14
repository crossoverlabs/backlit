# 0077. Name block fields by semantic purpose

- Status: Accepted; row-view work completed by [[0093]] and generalized by [[0094]];
  vocabulary amended by [[0119]]
- Date: 2026-07-29

## Context

Tables and datalists use interchangeable field lists. A calendar has named field
purposes that are not interchangeable. For example, only a date field can define the
event start. These purposes are not the presentation roles defined by [[0119]].

## Decision

Store each calendar purpose as a field property:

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

This makes unknown field pointers impossible. It also lets TypeScript restrict a
purpose, such as `start`, to a field kind.

The producer defines the calendar date range. Event data cannot define an empty month range. If no range exists, the renderer can use the event span as a fallback.

The optional `timeZone` defines how dates map to days. Without it, use the reader time zone.

The calendar is a terminal block. It contains only event display data.

## Consequences

- Blocks can use field lists or named field purposes, based on their semantics.
- Narrow purpose types can exclude extension-defined date-like fields until widened.
- Calendar rows include only fields used to draw each event.
- Calendar values use their selected presentation roles and normal defect reporting.
- Row navigation uses the later row-view design.
- Month navigation waits for query-state controls.
- Week and day calendar views remain open.
