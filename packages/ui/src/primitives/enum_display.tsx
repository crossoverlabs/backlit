/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { EnumField } from '@backlit/contract'

import { Badge } from '../components/ui/badge.tsx'
import type { FieldPrimitiveProps } from '../types.ts'

export function EnumDisplay({ field, value }: FieldPrimitiveProps<EnumField>): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  const values = Array.isArray(value) ? value : [value]
  const labelOf = (raw: unknown) =>
    field.options.find((option) => option.value === raw)?.label ?? String(raw)

  if (field.displayHint === 'badge') {
    return (
      <span className="flex flex-wrap gap-1">
        {values.map((raw) => (
          <Badge key={String(raw)} variant="secondary">
            {labelOf(raw)}
          </Badge>
        ))}
      </span>
    )
  }

  return values.map(labelOf).join(', ')
}
