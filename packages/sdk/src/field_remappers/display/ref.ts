/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'
import { remapLinkTarget } from '../../target_remappers/main.ts'

export const remapDisplayRef: FieldRemapper<'display', 'ref'> = (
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

  const values = field.cardinality === 'many' ? value : [value]

  if (!Array.isArray(values)) {
    return report(`expected an array of related records, got ${typeof value}`)
  }

  const remapped: unknown[] = []
  for (const member of values) {
    if (typeof member === 'string') {
      if (field.displayVariant !== undefined) {
        return report('a link needs the related record, got display text')
      }
      remapped.push(member)
      continue
    }

    if (typeof member === 'number' || typeof member === 'bigint') {
      if (field.displayVariant !== undefined) {
        return report('a link needs the related record, got display text')
      }
      remapped.push(String(member))
      continue
    }

    if (typeof member !== 'object' || member === null || Array.isArray(member)) {
      return report(`expected a related record, got ${typeof member}`)
    }

    const relatedRecord = member as Record<string, unknown>
    if (!Object.hasOwn(relatedRecord, field.displayKey)) {
      return report(`related record is missing "${field.displayKey}"`)
    }

    const linkData =
      field.displayVariant === undefined
        ? {}
        : remapLinkTarget(field.displayVariant, relatedRecord, report)
    if (linkData === undefined) {
      return undefined
    }

    remapped.push({ [field.displayKey]: relatedRecord[field.displayKey], ...linkData })
  }

  return field.cardinality === 'many' ? remapped : remapped[0]
}
