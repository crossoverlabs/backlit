/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRemapper } from '../../types.ts'

export const remapDisplayGroup: FieldRemapper<'display', 'group'> = (
  _value,
  field,
  record,
  parent,
  report
) => {
  const remapped: Record<string, unknown> = {}

  for (const member of field.fields) {
    const raw = record[member.name]
    const memberValue = parent.remapField(member, record, raw, 'display', 'display', (reason) => {
      return report(`"${member.name}": ${reason}`)
    })

    if (memberValue !== undefined) {
      remapped[member.name] = memberValue
    }
  }

  return remapped
}
