/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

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

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? report('got an invalid Date') : value.toISOString()
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return report('expected an epoch timestamp, got a non-finite number')
    }

    const fromEpoch = new Date(value)
    return Number.isNaN(fromEpoch.getTime())
      ? report('epoch timestamp is out of range')
      : fromEpoch.toISOString()
  }

  if (typeof value === 'string') {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime())
      ? report(`expected a parseable date, got ${JSON.stringify(value)}`)
      : parsed.toISOString()
  }

  return report(`expected a date, got ${typeof value}`)
}
