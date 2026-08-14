/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'
import { remapLookupTarget } from '../../target_remappers/main.ts'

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
      const lookupValue = remapLookupTarget(field.inputVariant, member, field.displayKey, report)
      if (lookupValue === undefined) {
        return undefined
      }

      remapped.push(lookupValue)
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
