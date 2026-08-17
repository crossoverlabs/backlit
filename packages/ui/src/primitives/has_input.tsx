/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { get } from 'react-hook-form'
import type { HasField } from '@backlit/contract'

import { useFormInitial } from '../context.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * Renders a has relation inside a form as read-only text. It does not
 * submit a control — a set of records is never one input ([[0130]]).
 *
 * The form's initial values arrive raw here, so each member's text is
 * read under the display field's name. This is the forms boundary
 * ([[0131]]): when forms read their initial values through the field
 * builders, this delegates like the display side does.
 */
export function HasInput({ field, name }: FieldInputProps<HasField>): React.ReactNode {
  const initial = useFormInitial()
  const value = get(initial, name) as unknown

  if (value === null || value === undefined) {
    return ''
  }

  const members = Array.isArray(value) ? value : [value]

  return members.map((member, index) => {
    const label =
      typeof member === 'object' && member !== null && !Array.isArray(member)
        ? String((member as Record<string, unknown>)[field.display.name] ?? '')
        : String(member)

    return (
      // The related records are fixed for this response and can share a label.
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <span key={index}>
        {index === 0 ? null : ', '}
        {label}
      </span>
    )
  })
}
