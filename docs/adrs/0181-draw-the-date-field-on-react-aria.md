# 0181. Draw the date field on React Aria

- Status: Accepted; changes the picker of [[0158]]
- Date: 2026-09-17

## Context

[[0158]] said the picker is a calendar in a popover with a time part. The design
system is built on Base UI ([[0180]]), and Base UI has no date field. A calendar
in a popover alone makes a person open the popover to set any value, and it
gives the keyboard no way to type a date.

React Aria has a date field: one part for each piece of the value, each part a
spin button a person types into or steps with the arrow keys.

## Decision

The design system draws `DateField` and `DateTimeField` on React Aria, from
`react-aria-components` and `@internationalized/date`. The month grid stays a
Base UI popover that holds the design system's calendar.

`DateTimeField` is one field with a `granularity`, not a date field beside a
time field. `granularity` sets the smallest part it shows, and is `minute` by
default. React Aria has no time picker, so a `time` precision keeps the native
input of [[0158]].

The field is controlled only. It takes a value and answers with a change; it
holds no value of its own.

The value crosses the boundary as text in the wire format of the precision,
never as a date object. The field reads the text into the calendar value it
needs and writes it back out.

The parts are not a labelable element, so the field cannot take a label from a
field root. It takes its own `aria-label`, and the control around it draws the
visible name.

The field reads a paste itself. The parts are not editable elements, so the
primitive gives them no paste, but the event still reaches the field from the
part under the pointer.

`minuteStep` is not applied to the field. A field has a granularity, not a
step, so a field that asks for a quarter of an hour accepts any minute. The
native input of the `input` variant still holds to the step.

## Consequences

- A person can type a date, step one part with the arrow keys, or open the
  month grid. A date needs no pointer.
- The design system depends on React Aria beside Base UI. The two meet only
  here.
- A test reads the value from the parts, each a spin button with its own
  `data-type`, not from one input value.
- `time` is the one precision drawn by the browser. Its control looks different
  from the other two.
- The zone rules of [[0158]] are unchanged. The field speaks local text with no
  zone, and the renderer reads an instant into the wall clock of the zone on
  the way in and back into an instant on the way out.
