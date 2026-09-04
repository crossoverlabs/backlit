/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/

/**
 * Converts a raw value to the wire format of the field's precision
 * ([[0158]]). A `day` is `YYYY-MM-DD`: a string passes through as it
 * is, and a `Date` or an epoch number gives its UTC calendar day. A
 * `datetime` is an ISO string with `Z`. A `time` is `HH:mm`: only a
 * string is accepted, because a `Date` has no wall clock time without
 * a zone. The server never applies a zone.
 */
export const remapDisplayDate: FieldRemapper<'display', 'date'> = (
  value,
  field,
  record,
  _parent,
  report
) => {
  if (!Object.hasOwn(record, field.name)) {
    return report('the field is missing from the record')
  }

  if (value === null || value === undefined) {
    return null
  }

  const precision = field.precision ?? 'datetime'

  if (precision === 'time') {
    if (typeof value !== 'string') {
      return report(`expected a HH:mm time string, got ${typeof value}`)
    }

    const match = TIME_PATTERN.exec(value)
    return match === null
      ? report(`expected a HH:mm time, got ${JSON.stringify(value)}`)
      : `${match[1]}:${match[2]}`
  }

  if (precision === 'day' && typeof value === 'string') {
    return DAY_PATTERN.test(value)
      ? value
      : report(`expected a YYYY-MM-DD day, got ${JSON.stringify(value)}`)
  }

  let date: Date

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return report('got an invalid Date')
    }
    date = value
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return report('expected an epoch timestamp, got a non-finite number')
    }

    date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      return report('epoch timestamp is out of range')
    }
  } else if (typeof value === 'string') {
    date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      return report(`expected a parseable date, got ${JSON.stringify(value)}`)
    }
  } else {
    return report(`expected a date, got ${typeof value}`)
  }

  return precision === 'day' ? date.toISOString().slice(0, 10) : date.toISOString()
}
