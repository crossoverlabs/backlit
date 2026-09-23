/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReportDefect } from '../types.ts'

/**
 * The methods a date object can carry, in the order they are read. A date
 * library is not a dependency of the SDK, thus a value is accepted for its
 * shape: `toJSDate` reads a Luxon `DateTime`, `toISOString` reads a `Date`
 * from another realm and a Moment, `toISO` reads a Luxon date that has no
 * `toJSDate`, and `toJSON` reads a Temporal value.
 *
 * The first method the value has is the one that is used, thus a library with
 * more than one of them keeps its most exact conversion.
 */
const DATE_METHODS = ['toJSDate', 'toISOString', 'toISO', 'toJSON'] as const

/** True when the value is an object that carries the named method. */
function hasMethod(value: object, name: string): boolean {
  return typeof (value as Record<string, unknown>)[name] === 'function'
}

/**
 * Reads a raw value as a date, or reports why it is not one ([[0158]]).
 *
 * A `Date`, an epoch number and a parseable string are read directly. Every
 * other object is read through one of the methods above, and what the method
 * returns goes through this function again — once, because the result of a
 * method is never an object with a method of its own.
 *
 * The caller converts the date to the wire format of its precision. A report
 * gives `undefined`, the same value a remapper returns for a defect.
 */
export function readDate(value: unknown, report: ReportDefect): Date | undefined {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      report('got an invalid Date')
      return undefined
    }
    return value
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      report('expected an epoch timestamp, got a non-finite number')
      return undefined
    }

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      report('epoch timestamp is out of range')
      return undefined
    }
    return date
  }

  if (typeof value === 'string') {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      report(`expected a parseable date, got ${JSON.stringify(value)}`)
      return undefined
    }
    return date
  }

  if (typeof value === 'object' && value !== null) {
    const method = DATE_METHODS.find((name) => hasMethod(value, name))

    if (method !== undefined) {
      const converted = (value as unknown as Record<string, () => unknown>)[method]!()

      if (converted instanceof Date || typeof converted === 'string') {
        return readDate(converted, report)
      }

      report(`expected ${method}() to give a date, got ${typeof converted}`)
      return undefined
    }
  }

  report(`expected a date, got ${typeof value}`)
  return undefined
}
