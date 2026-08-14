/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapInputGroup: FieldRemapper<'input', 'group'> = (
  value,
  field,
  _record,
  parent,
  report
) => {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'object' || Array.isArray(value)) {
    return report(`expected an object at the group's name, got ${typeof value}`)
  }

  const input = value as Record<string, unknown>
  const remapped: Record<string, unknown> = { ...input }

  for (const member of field.fields) {
    if (!Object.hasOwn(input, member.name)) {
      continue
    }

    const raw = input[member.name]
    const memberValue = parent.remapField(member, input, raw, 'input', 'input', (reason) => {
      return report(`"${member.name}": ${reason}`)
    })

    if (memberValue === undefined) {
      delete remapped[member.name]
    } else {
      remapped[member.name] = memberValue
    }
  }

  return remapped
}
