/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'
import type { DateDisplayVariant, DateField, DatePrecision } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

type DateFormatters = {
  date: Intl.DateTimeFormat
  datetime: Intl.DateTimeFormat
  time: Intl.DateTimeFormat
  full: Intl.DateTimeFormat
  relative: Intl.RelativeTimeFormat
}

/**
 * Reads a wire value as an instant, with the zone it must be formatted in. A
 * `day` and a `time` carry no zone: they read as UTC and format as UTC, so
 * the wall clock they name comes back unchanged. A value that does not
 * parse gives `undefined`.
 */
function instantOf(
  value: unknown,
  precision: DatePrecision,
  timeZone: string
): { instant: Date; zone: string } | undefined {
  if (typeof value !== 'string' || value === '') {
    return undefined
  }

  const instant =
    precision === 'day'
      ? new Date(`${value}T00:00:00.000Z`)
      : precision === 'time'
        ? new Date(`1970-01-01T${value}:00.000Z`)
        : new Date(value)

  return Number.isNaN(instant.getTime())
    ? undefined
    : { instant, zone: precision === 'datetime' ? timeZone : 'UTC' }
}

/**
 * Narrows the variant to what the precision can show. A `time` shows only a
 * time. A `day` shows only a date, or a relative phrase in days.
 */
function styleOf(
  variant: DateDisplayVariant | undefined,
  precision: DatePrecision
): DateDisplayVariant {
  if (precision === 'time') {
    return 'time'
  }

  if (precision === 'day') {
    return variant === 'relative' ? 'relative' : 'date'
  }

  return variant ?? 'date'
}

/**
 * Builds the formatters for one zone. A zone name cannot combine with the
 * `dateStyle` and `timeStyle` presets, so the formatters that name the zone
 * list their parts instead.
 */
function createFormatters(
  locale: string | undefined,
  zone: string,
  namesZone: boolean,
  precision: DatePrecision
): DateFormatters {
  const timeParts = { hour: 'numeric', minute: '2-digit', timeZone: zone } as const
  const dateParts = { year: 'numeric', month: 'short', day: 'numeric', timeZone: zone } as const

  return {
    date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: zone }),
    datetime: namesZone
      ? new Intl.DateTimeFormat(locale, { ...dateParts, ...timeParts, timeZoneName: 'short' })
      : new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: zone,
        }),
    time: namesZone
      ? new Intl.DateTimeFormat(locale, { ...timeParts, timeZoneName: 'short' })
      : new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: zone }),
    full:
      precision === 'datetime'
        ? new Intl.DateTimeFormat(locale, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            ...timeParts,
            timeZoneName: 'short',
          })
        : new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: zone }),
    relative: new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }),
  }
}

/** The UTC midnight of the viewer's calendar day now, in the viewer's zone. */
function todayIn(timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)

  return Date.UTC(read('year'), read('month') - 1, read('day'))
}

/**
 * Formats an instant against the present. Inside seven days it is a coarse
 * phrase: "in 3 hours", "2 days ago", or "today" for a day. Outside seven
 * days it is a medium date.
 */
function formatRelative(
  instant: Date,
  precision: DatePrecision,
  viewerZone: string,
  formatters: DateFormatters
): string {
  const delta =
    precision === 'day' ? instant.getTime() - todayIn(viewerZone) : instant.getTime() - Date.now()

  if (Math.abs(delta) > WEEK) {
    return formatters.date.format(instant)
  }

  const step = (unit: number, name: Intl.RelativeTimeFormatUnit) =>
    formatters.relative.format(Math.round(delta / unit), name)

  if (precision === 'day') return step(DAY, 'day')
  if (Math.abs(delta) < HOUR) return step(MINUTE, 'minute')
  if (Math.abs(delta) < DAY) return step(HOUR, 'hour')
  return step(DAY, 'day')
}

/**
 * Renders a date field in the wire format of its precision ([[0158]]). A
 * `datetime` shows in the field's zone, or the context zone, or the browser
 * zone, and names the zone when the field's zone is not the viewer's. A
 * `day` and a `time` show the wall clock they carry.
 *
 * The `relative` variant follows one fixed rule: inside seven days of the
 * present it shows a relative phrase, outside it shows a medium date. Both
 * carry the full value as a hover title.
 *
 * A value that cannot be parsed renders as empty rather than "Invalid Date".
 */
export function DateDisplay({ field, value }: FieldPrimitiveProps<DateField>): React.ReactNode {
  const { locale, timeZone: contextZone } = useBacklit()
  const precision = field.precision ?? 'datetime'
  const style = styleOf(field.displayVariant, precision)
  const viewerZone = contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const timeZone = field.timeZone ?? viewerZone
  const zone = precision === 'datetime' ? timeZone : 'UTC'
  const namesZone = precision === 'datetime' && timeZone !== viewerZone
  const formatters = useMemo(
    () => createFormatters(locale, zone, namesZone, precision),
    [locale, zone, namesZone, precision]
  )

  const parsed = instantOf(value, precision, timeZone)
  if (parsed === undefined) {
    return ''
  }

  if (style !== 'relative') {
    return (
      <span className="whitespace-nowrap tabular-nums">
        {formatters[style].format(parsed.instant)}
      </span>
    )
  }

  return (
    <span className="whitespace-nowrap tabular-nums" title={formatters.full.format(parsed.instant)}>
      {formatRelative(parsed.instant, precision, viewerZone, formatters)}
    </span>
  )
}
