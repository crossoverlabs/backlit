/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { ControllerRenderProps } from 'react-hook-form'
import type { DateField as DateFieldNode, DatePrecision } from '@backlit/contract'
import { DateField, DateTimeField, Input } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import type { FieldInputProps } from '../types.ts'

/** A reading of a clock on a wall: the fields a person picks, in one zone. */
type WallClock = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

const pad = (part: number): string => String(part).padStart(2, '0')

/** Reads the wall clock of an instant in a zone. */
function wallClockOf(instant: Date, timeZone: string): WallClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instant)
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
  }
}

/**
 * Finds the instant a wall clock names in a zone. The first guess treats the
 * reading as UTC; each pass corrects it by the offset the zone shows at that
 * guess. Two passes settle a reading across a daylight saving change.
 */
function instantOf(clock: WallClock, timeZone: string): Date {
  const wanted = Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute)
  let guess = wanted

  for (let pass = 0; pass < 2; pass++) {
    const read = wallClockOf(new Date(guess), timeZone)
    guess += wanted - Date.UTC(read.year, read.month - 1, read.day, read.hour, read.minute)
  }

  return new Date(guess)
}

/**
 * Splits a wire value into the wall clock it names. A `day` value has no
 * zone and reads as it is. A `datetime` value is an instant, read in the
 * zone. A value that does not parse gives `undefined`.
 */
function clockOf(
  value: unknown,
  precision: DatePrecision,
  timeZone: string
): WallClock | undefined {
  if (typeof value !== 'string' || value === '') {
    return undefined
  }

  if (precision === 'day') {
    const [year, month, day] = value.split('-').map(Number)
    return year && month && day ? { year, month, day, hour: 0, minute: 0 } : undefined
  }

  const instant = new Date(value)
  return Number.isNaN(instant.getTime()) ? undefined : wallClockOf(instant, timeZone)
}

/** Joins a wall clock back into the wire value of the precision. */
function wireOf(clock: WallClock, precision: DatePrecision, timeZone: string): string {
  return precision === 'day'
    ? `${clock.year}-${pad(clock.month)}-${pad(clock.day)}`
    : instantOf(clock, timeZone).toISOString()
}

/**
 * The text a wall clock reads as in the field, and in a native `date` or
 * `datetime-local` input. Both take the same shape.
 */
function localTextOf(clock: WallClock | undefined, precision: DatePrecision): string {
  if (clock === undefined) {
    return ''
  }

  const day = `${clock.year}-${pad(clock.month)}-${pad(clock.day)}`
  return precision === 'day' ? day : `${day}T${pad(clock.hour)}:${pad(clock.minute)}`
}

/** Parses the text a field or a native input reports. Seconds are ignored. */
function clockOfLocalText(text: string): WallClock | undefined {
  const [day = '', time = '00:00'] = text.split('T')
  const [year, month, date] = day.split('-').map(Number)
  const [hour = 0, minute = 0] = time.split(':').map(Number)

  return year && month && date ? { year, month, day: date, hour, minute } : undefined
}

/** Draws a `time` value as an `HH:mm` input. Both input variants draw the same control. */
function drawTimeControl(field: DateFieldNode, wiring: ControllerRenderProps): React.ReactElement {
  return (
    <Input
      disabled={wiring.disabled}
      max={field.max}
      min={field.min}
      name={wiring.name}
      onBlur={wiring.onBlur}
      onChange={(event) => wiring.onChange(event.target.value === '' ? null : event.target.value)}
      ref={wiring.ref}
      step={(field.minuteStep ?? 1) * 60}
      type="time"
      value={typeof wiring.value === 'string' ? wiring.value : ''}
    />
  )
}

/** Draws a `day` or `datetime` value through the browser's own input. */
function drawNativeControl(
  field: DateFieldNode,
  wiring: ControllerRenderProps,
  timeZone: string
): React.ReactElement {
  const precision = field.precision ?? 'datetime'

  return (
    <Input
      disabled={wiring.disabled}
      max={localTextOf(clockOf(field.max, precision, timeZone), precision)}
      min={localTextOf(clockOf(field.min, precision, timeZone), precision)}
      name={wiring.name}
      onBlur={wiring.onBlur}
      onChange={(event) => {
        const clock = clockOfLocalText(event.target.value)
        wiring.onChange(clock === undefined ? null : wireOf(clock, precision, timeZone))
      }}
      ref={wiring.ref}
      step={precision === 'datetime' ? (field.minuteStep ?? 1) * 60 : undefined}
      type={precision === 'day' ? 'date' : 'datetime-local'}
      value={localTextOf(clockOf(wiring.value, precision, timeZone), precision)}
    />
  )
}

/**
 * Draws a `day` or a `datetime` value through the design system's field: a
 * part for each piece of the value, and a month grid in a popover the field
 * holds itself.
 *
 * The field speaks local text with no zone. A `day` value is that text
 * already. A `datetime` value is an instant, so it is read into the wall
 * clock of the zone on the way in and back into an instant on the way out —
 * the same pair of readings the native control uses.
 *
 * The label sits above, drawn by the control around this one, and the parts
 * of a field are not a labelable element. So the name is given as an
 * `aria-label` rather than drawn a second time.
 *
 * `minuteStep` is not applied here. The field has a granularity, not a step,
 * so a field that asks for a quarter of an hour takes any minute. The native
 * control still holds to the step.
 */
function drawFieldControl(
  field: DateFieldNode,
  wiring: ControllerRenderProps,
  timeZone: string
): React.ReactElement {
  const precision = field.precision ?? 'datetime'
  const text = localTextOf(clockOf(wiring.value, precision, timeZone), precision)
  const lowest = localTextOf(clockOf(field.min, precision, timeZone), precision)
  const highest = localTextOf(clockOf(field.max, precision, timeZone), precision)

  const commit = (next: string | undefined) => {
    const clock = next === undefined || next === '' ? undefined : clockOfLocalText(next)
    wiring.onChange(clock === undefined ? null : wireOf(clock, precision, timeZone))
  }

  const shared = {
    'aria-label': field.label,
    'isDisabled': wiring.disabled ?? false,
    'onBlur': wiring.onBlur,
    'value': text === '' ? undefined : text,
    'onValueChange': commit,
    ...(lowest === '' ? {} : { min: lowest }),
    ...(highest === '' ? {} : { max: highest }),
  }

  return precision === 'day' ? <DateField {...shared} /> : <DateTimeField {...shared} />
}

/**
 * Edits a date field in the wire format of its precision ([[0158]]). A
 * `datetime` is picked as a wall clock in the field's zone, or the context
 * zone, or the browser zone, and stored as the instant that clock names. A
 * `day` and a `time` carry no zone and pass through as they are.
 */
export function DateInput({
  field,
  name,
  disabled,
}: FieldInputProps<DateFieldNode>): React.ReactElement {
  const { control } = useFormContext()
  const { timeZone: contextZone } = useBacklit()
  const precision = field.precision ?? 'datetime'
  const timeZone = field.timeZone ?? contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) =>
        precision === 'time'
          ? drawTimeControl(field, wiring)
          : field.inputVariant === 'input'
            ? drawNativeControl(field, wiring, timeZone)
            : drawFieldControl(field, wiring, timeZone)
      }
    />
  )
}
