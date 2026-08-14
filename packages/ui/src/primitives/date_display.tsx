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
import type { DateField } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 30 * DAY
const YEAR = 365 * DAY

/** Formats a date as a coarse "in 3 days" / "2 months ago" against the present. */
function formatRelative(date: Date, formatter: Intl.RelativeTimeFormat): string {
  const delta = date.getTime() - Date.now()
  const magnitude = Math.abs(delta)
  const step = (unit: number, name: Intl.RelativeTimeFormatUnit) =>
    formatter.format(Math.round(delta / unit), name)

  if (magnitude < HOUR) return step(MINUTE, 'minute')
  if (magnitude < DAY) return step(HOUR, 'hour')
  if (magnitude < WEEK) return step(DAY, 'day')
  if (magnitude < MONTH) return step(WEEK, 'week')
  if (magnitude < YEAR) return step(MONTH, 'month')
  return step(YEAR, 'year')
}

/**
 * Renders a date field. The value always arrives as an ISO string, and the
 * field's `displayVariant` decides how it is shown: a medium date, a date and time, a
 * time on its own, or a phrase like "3 days ago".
 *
 * A value that cannot be parsed renders as empty rather than "Invalid Date".
 */
export function DateDisplay({ field, value }: FieldPrimitiveProps<DateField>): React.ReactNode {
  const { locale } = useBacklit()
  const formatter = useMemo(() => {
    return field.displayVariant === 'relative'
      ? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
      : new Intl.DateTimeFormat(
          locale,
          field.displayVariant === 'datetime'
            ? { dateStyle: 'medium', timeStyle: 'short' }
            : field.displayVariant === 'time'
              ? { timeStyle: 'short' }
              : { dateStyle: 'medium' }
        )
  }, [field.displayVariant, locale])

  if (value === null || value === undefined || value === '') {
    return ''
  }

  const date = new Date(value as string)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const text =
    formatter instanceof Intl.RelativeTimeFormat
      ? formatRelative(date, formatter)
      : formatter.format(date)

  return <span className="whitespace-nowrap tabular-nums">{text}</span>
}
