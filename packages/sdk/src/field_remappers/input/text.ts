/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapInputText: FieldRemapper<'input', 'text'> = (
  value,
  _field,
  _record,
  _parent,
  report
) => {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'string') {
    return value
  }

  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? String(value)
      : report('expected a string, got a non-finite number')
  }

  if (typeof value === 'bigint') {
    return String(value)
  }

  return report(`expected a string, got ${typeof value}`)
}
