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
import { FieldValue } from './field_value.tsx'
import type { FieldInputProps } from '../types.ts'

/**
 * Renders a has relation inside a form as read-only values. It does not
 * submit a control — a set of records is never one input ([[0130]]).
 *
 * The form's initial values arrive converted through the field builders
 * ([[0131]]), so each member draws through the display field the relation
 * nests, the way the display side does.
 */
export function HasInput({ field, name }: FieldInputProps<HasField>): React.ReactNode {
  const initial = useFormInitial()
  const value = get(initial, name) as unknown

  if (value === null || value === undefined) {
    return ''
  }

  // A read of an array through `Array.isArray` on an unknown gives `any[]`,
  // which would carry `any` into the value below. The members stay unknown.
  const members: unknown[] = Array.isArray(value) ? value : [value]

  return members.map((member, index) => (
    // Related values are fixed per response and two may repeat, so the
    // index is the stable key here.
    // eslint-disable-next-line @eslint-react/no-array-index-key
    <span key={index}>
      {index === 0 ? null : ', '}
      <FieldValue field={field.display} value={member} />
    </span>
  ))
}
