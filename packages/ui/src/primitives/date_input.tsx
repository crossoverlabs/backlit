/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo, useState } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { ControllerRenderProps } from 'react-hook-form'
import type { DateField, DatePrecision } from '@backlit/contract'
import {
  Button,
  Calendar,
  Input,
  Popover,
  PopoverPopup,
  PopoverTrigger,
} from '@backlit/design-system'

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

/** A browser-local `Date` on the wall clock's day, the form the calendar works in. */
function calendarDayOf(clock: WallClock): Date {
  return new Date(clock.year, clock.month - 1, clock.day)
}

/** The text a native `date` or `datetime-local` input shows for a wall clock. */
function nativeTextOf(clock: WallClock | undefined, precision: DatePrecision): string {
  if (clock === undefined) {
    return ''
  }

  const day = `${clock.year}-${pad(clock.month)}-${pad(clock.day)}`
  return precision === 'day' ? day : `${day}T${pad(clock.hour)}:${pad(clock.minute)}`
}

/** Parses the text a native `date` or `datetime-local` input reports. */
function clockOfNativeText(text: string): WallClock | undefined {
  const [day = '', time = '00:00'] = text.split('T')
  const [year, month, date] = day.split('-').map(Number)
  const [hour = 0, minute = 0] = time.split(':').map(Number)

  return year && month && date ? { year, month, day: date, hour, minute } : undefined
}

/** The formatter for the text the picker's trigger shows. */
function createTriggerFormatter(
  locale: string | undefined,
  precision: DatePrecision,
  timeZone: string
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(
    locale,
    precision === 'day'
      ? { dateStyle: 'medium', timeZone: 'UTC' }
      : { dateStyle: 'medium', timeStyle: 'short', timeZone }
  )
}

/** Draws a `time` value as an `HH:mm` input. Both input variants draw the same control. */
function drawTimeControl(field: DateField, wiring: ControllerRenderProps): React.ReactElement {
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
  field: DateField,
  wiring: ControllerRenderProps,
  timeZone: string
): React.ReactElement {
  const precision = field.precision ?? 'datetime'

  return (
    <Input
      disabled={wiring.disabled}
      max={nativeTextOf(clockOf(field.max, precision, timeZone), precision)}
      min={nativeTextOf(clockOf(field.min, precision, timeZone), precision)}
      name={wiring.name}
      onBlur={wiring.onBlur}
      onChange={(event) => {
        const clock = clockOfNativeText(event.target.value)
        wiring.onChange(clock === undefined ? null : wireOf(clock, precision, timeZone))
      }}
      ref={wiring.ref}
      step={precision === 'datetime' ? (field.minuteStep ?? 1) * 60 : undefined}
      type={precision === 'day' ? 'date' : 'datetime-local'}
      value={nativeTextOf(clockOf(wiring.value, precision, timeZone), precision)}
    />
  )
}

/**
 * Draws a `day` or `datetime` value through a calendar in a popover, with a
 * time part for `datetime`. The trigger is a read-only input so the field's
 * label attaches to it and it reads as the value it holds. A day field
 * closes on the pick; a datetime field stays open for the time part.
 */
function drawPickerControl(
  field: DateField,
  wiring: ControllerRenderProps,
  timeZone: string,
  formatter: Intl.DateTimeFormat,
  open: boolean,
  setOpen: (open: boolean) => void
): React.ReactElement {
  const precision = field.precision ?? 'datetime'
  const clock = clockOf(wiring.value, precision, timeZone)
  const lowest = clockOf(field.min, precision, timeZone)
  const highest = clockOf(field.max, precision, timeZone)
  const text =
    clock === undefined
      ? ''
      : formatter.format(
          precision === 'day'
            ? new Date(Date.UTC(clock.year, clock.month - 1, clock.day))
            : instantOf(clock, timeZone)
        )

  const commit = (next: WallClock | undefined) => {
    wiring.onChange(next === undefined ? null : wireOf(next, precision, timeZone))
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        nativeButton={false}
        render={
          <Input
            disabled={wiring.disabled}
            name={wiring.name}
            onBlur={wiring.onBlur}
            placeholder={precision === 'day' ? 'Pick a date' : 'Pick a date and time'}
            readOnly
            ref={wiring.ref}
            value={text}
          />
        }
      />
      <PopoverPopup align="start">
        <Calendar
          mode="single"
          {...(clock !== undefined && {
            selected: calendarDayOf(clock),
            defaultMonth: calendarDayOf(clock),
          })}
          disabled={[
            ...(lowest === undefined ? [] : [{ before: calendarDayOf(lowest) }]),
            ...(highest === undefined ? [] : [{ after: calendarDayOf(highest) }]),
          ]}
          onSelect={(picked) => {
            if (picked === undefined) {
              commit(undefined)
              return
            }

            commit({
              year: picked.getFullYear(),
              month: picked.getMonth() + 1,
              day: picked.getDate(),
              hour: clock?.hour ?? 0,
              minute: clock?.minute ?? 0,
            })

            if (precision === 'day') {
              setOpen(false)
            }
          }}
        />
        <div className="flex items-center justify-between gap-2 px-2 pb-1">
          {precision === 'datetime' ? (
            <Input
              aria-label="Time"
              className="w-auto"
              onChange={(event) => {
                const [hour = 0, minute = 0] = event.target.value.split(':').map(Number)
                const today = wallClockOf(new Date(), timeZone)
                commit({ ...(clock ?? today), hour, minute })
              }}
              step={(field.minuteStep ?? 1) * 60}
              type="time"
              value={clock === undefined ? '' : `${pad(clock.hour)}:${pad(clock.minute)}`}
            />
          ) : (
            <span />
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={clock === undefined}
            onClick={() => {
              commit(undefined)
              setOpen(false)
            }}
          >
            Clear
          </Button>
        </div>
      </PopoverPopup>
    </Popover>
  )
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
}: FieldInputProps<DateField>): React.ReactElement {
  const { control } = useFormContext()
  const { locale, timeZone: contextZone } = useBacklit()
  const [open, setOpen] = useState(false)
  const precision = field.precision ?? 'datetime'
  const timeZone = field.timeZone ?? contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatter = useMemo(
    () => createTriggerFormatter(locale, precision, timeZone),
    [locale, precision, timeZone]
  )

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
            : drawPickerControl(field, wiring, timeZone, formatter, open, setOpen)
      }
    />
  )
}
