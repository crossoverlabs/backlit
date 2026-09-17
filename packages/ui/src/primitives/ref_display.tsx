/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { HasField, RefField } from '@backlit/contract'

import { FieldValue } from './field_value.tsx'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Renders a relation's value by delegating to the field the relation
 * displays through ([[0130]]): the node nests that field under
 * `display`, and each member's value arrived resolved through it — its
 * own conversion, its own variant, a link included. Nothing here reads
 * keys or knows the related resource.
 *
 * A relation pointing at several — a has, or a ref whose `cardinality`
 * is `many` — arrives as an array and draws as one value after another,
 * which is why this maps rather than reading one value.
 */
export function RefDisplay({
  field,
  value,
}: FieldPrimitiveProps<RefField | HasField>): React.ReactNode {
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
