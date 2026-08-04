/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { GroupField } from '@backlit/contract'

import { isEmptyValue } from './helpers.ts'
import { FieldValue } from './field_value.tsx'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders a group of fields that are one property — an address, a name across
 * two columns — by rendering each of its fields in the order they were declared.
 *
 * The value is the object the group travels as, so each field is looked up in it
 * under its own key. `parent` is passed down unchanged, so a field inside a
 * group sees the block it is really in rather than the group.
 *
 * A part with no value is left out rather than drawn as a blank, so an address
 * with no second line closes up instead of showing a gap.
 *
 * The parts are stacked and nothing else. Whether they read better on one line
 * is a question about this surface, and an application that wants a different
 * answer registers its own component for the kind.
 */
export function GroupDisplay({
  field,
  value,
  parent,
}: FieldPrimitiveProps<GroupField>): React.ReactNode {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return ''
  }

  const record = value as Record<string, unknown>
  const shown = field.fields.filter((member) => !isEmptyValue(record[member.name]))

  if (shown.length === 0) {
    return ''
  }

  return (
    <span className="flex flex-col">
      {shown.map((member) => (
        // Each part gets its own element: a field renders as bare text when its
        // kind has nothing to wrap it in, and bare text will not stack.
        <span key={member.name}>
          <FieldValue field={member} parent={parent} value={record[member.name]} />
        </span>
      ))}
    </span>
  )
}
