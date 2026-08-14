/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapInputRef: FieldRemapper<'input', 'ref'> = (
  value,
  field,
  _record,
  _parent,
  report
) => {
  if (value === null || value === undefined) {
    return null
  }

  const values = field.cardinality === 'many' ? value : [value]
  if (!Array.isArray(values)) {
    return report(`expected an array of related records, got ${typeof value}`)
  }

  const remapped: unknown[] = []
  for (const member of values) {
    if (field.inputVariant?.kind === 'lookup') {
      if (typeof member === 'string' || typeof member === 'number') {
        remapped.push(member)
        continue
      }

      if (typeof member !== 'object' || member === null || Array.isArray(member)) {
        return report(`expected the related record or its stored value, got ${typeof member}`)
      }

      const record = member as Record<string, unknown>
      if ('value' in record && 'label' in record && Object.keys(record).length === 2) {
        remapped.push(record)
        continue
      }

      if (!(field.inputVariant.pick in record)) {
        return report(`related record is missing "${field.inputVariant.pick}", the lookup's pick`)
      }

      remapped.push({
        value: record[field.inputVariant.pick],
        label: String(record[field.displayKey] ?? ''),
      })
      continue
    }

    if (typeof member === 'string') {
      remapped.push(member)
      continue
    }

    if (typeof member === 'number' || typeof member === 'bigint') {
      remapped.push(String(member))
      continue
    }

    if (typeof member !== 'object' || member === null || Array.isArray(member)) {
      return report(`expected a related record, got ${typeof member}`)
    }

    const record = member as Record<string, unknown>
    if (!(field.displayKey in record)) {
      return report(`related record is missing "${field.displayKey}"`)
    }
    remapped.push({ [field.displayKey]: record[field.displayKey] })
  }

  return field.cardinality === 'many' ? remapped : remapped[0]
}
