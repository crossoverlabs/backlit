/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

/**
 * Converts a raw value to the wire number. Conversion is the whole job
 * ([[0131]]): the field's own emit owns presence checks and variant
 * parameters, so nothing here reads the record or the variant.
 */
export const remapDisplayNumber: FieldRemapper<'display', 'number'> = (
  value,
  _field,
  _record,
  _parent,
  report
) => {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return report('expected a finite number')
    }
    return value
  }

  if (typeof value === 'bigint') {
    const widened = Number(value)
    if (!Number.isSafeInteger(widened)) {
      return report('bigint is outside the safe integer range')
    }
    return widened
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()

    if (trimmed === '') {
      return report('expected a number, got an empty string')
    }

    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      return report(`expected a number, got ${JSON.stringify(value)}`)
    }
    return parsed
  }

  return report(`expected a number, got ${typeof value}`)
}
