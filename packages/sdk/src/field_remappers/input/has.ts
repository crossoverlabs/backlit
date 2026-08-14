/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapInputHas: FieldRemapper<'input', 'has'> = (
  value,
  field,
  _record,
  _parent,
  report
) => {
  if (value === null || value === undefined) {
    return null
  }

  if (!Array.isArray(value)) {
    return report(`expected an array of related records, got ${typeof value}`)
  }

  const keys = new Set([field.displayKey])
  if (field.inputVariant !== undefined) {
    for (const key of field.inputVariant.argsKeys) {
      keys.add(key)
    }
  }

  const remapped: unknown[] = []
  for (const member of value) {
    if (typeof member === 'string') {
      if (field.inputVariant !== undefined) {
        return report('a link needs the related record, got display text')
      }
      remapped.push(member)
      continue
    }

    if (typeof member === 'number' || typeof member === 'bigint') {
      if (field.inputVariant !== undefined) {
        return report('a link needs the related record, got display text')
      }
      remapped.push(String(member))
      continue
    }

    if (typeof member !== 'object' || member === null || Array.isArray(member)) {
      return report(`expected a related record, got ${typeof member}`)
    }

    const record = member as Record<string, unknown>
    const trimmed: Record<string, unknown> = {}
    for (const key of keys) {
      if (!(key in record)) {
        return report(`related record is missing "${key}"`)
      }
      trimmed[key] = record[key]
    }
    remapped.push(trimmed)
  }

  return remapped
}
