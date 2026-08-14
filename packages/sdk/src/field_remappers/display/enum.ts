/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapDisplayEnum: FieldRemapper<'display', 'enum'> = (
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

  if (field.cardinality === 'many') {
    if (!Array.isArray(value)) {
      return report(`expected an array of enum values, got ${typeof value}`)
    }

    const members: string[] = []

    for (const member of value) {
      const candidate =
        typeof member === 'string'
          ? member
          : typeof member === 'number'
            ? String(member)
            : undefined

      if (candidate === undefined || !field.options.some((option) => option.value === candidate)) {
        return report(`${JSON.stringify(member)} is not one of the allowed options`)
      }

      members.push(candidate)
    }

    return members
  }

  const candidate =
    typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined

  if (candidate === undefined || !field.options.some((option) => option.value === candidate)) {
    return report(`${JSON.stringify(value)} is not one of the allowed options`)
  }

  return candidate
}
