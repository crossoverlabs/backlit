/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapDisplayNumber: FieldRemapper<'display', 'number'> = (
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

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : report('expected a finite number')
  }

  if (typeof value === 'bigint') {
    const widened = Number(value)
    return Number.isSafeInteger(widened)
      ? widened
      : report('bigint is outside the safe integer range')
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()

    if (trimmed === '') {
      return report('expected a number, got an empty string')
    }

    const parsed = Number(trimmed)
    return Number.isFinite(parsed)
      ? parsed
      : report(`expected a number, got ${JSON.stringify(value)}`)
  }

  return report(`expected a number, got ${typeof value}`)
}
