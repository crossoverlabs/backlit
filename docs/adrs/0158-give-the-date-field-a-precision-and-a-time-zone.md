# 0158. Give the date field a precision and a time zone

- Status: Accepted; amends [[0001]] and the date parts of [[0119]]; picker
  changed by [[0181]] (2026-09-17)
- Date: 2026-09-04

## Context

The date field carries one value shape: an instant as an ISO string. The display
variant `date`, `datetime`, or `time` also selects the input type. An author who wants
a day field sets `displayVariant: 'date'`, and the picker writes `T00:00:00.000Z` on
the wire. A day field that must never move by a zone becomes an instant that does.

The picker reads and writes UTC. A viewer in Asia/Kolkata who opens an 11:00 slot sees
05:30. The client context has a `locale`, and no time zone. The calendar extension
carries its own `timeZone` per block because the field has none.

The input variant defaults to a plain text box. Every date field in an app sets
`inputVariant: 'picker'`.

## Decision

The date field gets a `precision`. It says what the value is. The display variant says
only how the value is shown.

| Precision  | Value                      | Wire format               | Zone     |
| ---------- | -------------------------- | ------------------------- | -------- |
| `day`      | a calendar date            | `YYYY-MM-DD`              | none     |
| `datetime` | an instant                 | ISO 8601 with `Z`         | applied  |
| `time`     | a wall clock time          | `HH:mm`                   | none     |

The default precision is `datetime`. It keeps the current wire format for every
existing date field.

The remappers keep the wire format of each precision. A `day` value passes through as
its string. A JavaScript `Date` for a `day` field converts to its UTC calendar day. A
`datetime` value converts to an ISO string as it does now. A `time` value passes
through as its string. The server never applies a zone.

The client context gets a `timeZone` beside `locale`. The host supplies it. An absent
value uses the browser zone. A `datetime` field can set its own `timeZone` for a value
that belongs to a place and not to the viewer. The picker and the display use the field
zone when it is set, and the context zone when it is not. The display adds the zone
name when the field zone differs from the context zone.

The input type derives from the precision and not from the display variant. The input
variant defaults to `picker`. The picker is a coss calendar in a popover, with a time
part for `datetime`, and only the time part for `time`. The `input` variant renders the
native browser input for the precision. Both variants convert a wall clock value in the
active zone to the wire format.

The picker always shows a clear control. The renderer cannot know if a field is
required. The action schema rejects an empty required value.

The field accepts `min` and `max` in its own wire format. The picker disables values
outside them. The server does not validate them.

The field accepts a `minuteStep` for the time part. The default is `1`.

The `relative` display variant follows a fixed rule. A value inside seven days of the
present shows as a relative phrase. A value outside that window shows as a medium
date. Both carry the full formatted value as a hover title.

## Consequences

- A day field never moves by a zone. A `datetime` field always shows in one known zone.
- The display variant and the input type are independent. A `datetime` field can show
  only its day.
- Every `datetime` field in an app follows the context zone with no per-field setting.
- The `timeZone` on a calendar block and on a date field have one shape.
- ADR 0001 gains an exception: a precision is a value option on one kind, not a new
  kind. The remappers, the primitives, and the filters branch on it.
- Date inputs work without `inputVariant: 'picker'` on every field.
- A business calendar for closed days and holidays is not part of the field. It waits
  for its own decision.

## Amendment (2026-09-17)

[[0181]] changes what the `picker` variant draws. It is a React Aria date field
with one part for each piece of the value, and the month grid opens in a
popover beside it. A `datetime` field is one field with a granularity, not a
calendar with a time part. A `time` field keeps the native input. Everything
above about precision, zones, `min`, `max` and the display variants is
unchanged, and `minuteStep` now applies to the native input alone.
