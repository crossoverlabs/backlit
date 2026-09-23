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
 * under its own key. Each child uses its display role because this component
 * owns the complete display behavior of a group.
 *
 * A part with no value is left out rather than drawn as a blank, so an address
 * with no second line closes up instead of showing a gap.
 *
 * The parts are stacked. An image part is the one exception ([[0202]]): it goes
 * first, and the other parts stack to its right, the way an avatar sits beside
 * a name. Whether the parts read better on one line is a question about this
 * surface, and an application that wants a different answer registers its own
 * component for the kind.
 */
export function GroupDisplay({ field, value }: FieldPrimitiveProps<GroupField>): React.ReactNode {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return ''
  }

  const record = value as Record<string, unknown>
  const shown = field.fields.filter((member) => !isEmptyValue(record[member.name]))

  if (shown.length === 0) {
    return ''
  }

  const images = shown.filter((member) => member.kind === 'image')
  const parts = shown.filter((member) => member.kind !== 'image')

  const stack = (
    <span className="flex min-w-0 flex-col">
      {parts.map((member) => (
        // Each part gets its own element: a field renders as bare text when its
        // kind has nothing to wrap it in, and bare text will not stack.
        <span key={member.name}>
          <FieldValue field={member} value={record[member.name]} />
        </span>
      ))}
    </span>
  )

  if (images.length === 0) {
    return stack
  }

  return (
    <span className="inline-flex items-center gap-2 text-start" data-slot="group-with-image">
      {images.map((member) => (
        <FieldValue key={member.name} field={member} value={record[member.name]} />
      ))}
      {parts.length > 0 && stack}
    </span>
  )
}
