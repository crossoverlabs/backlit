/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { EnumField, EnumTone } from '@backlit/contract'

import { Badge } from '@backlit/design-system'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Maps an option's semantic tone ([[0053]]) to a themed badge variant. An option
 * with no tone falls through to the neutral secondary badge, so an untoned enum
 * renders exactly as before.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
} as const satisfies Record<EnumTone, string>

export function EnumDisplay({ field, value }: FieldPrimitiveProps<EnumField>): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  const values = Array.isArray(value) ? value : [value]
  const optionOf = (raw: unknown) => field.options.find((option) => option.value === raw)

  if (field.displayHint === 'badge') {
    return (
      <span className="flex flex-wrap gap-1">
        {values.map((raw) => {
          const option = optionOf(raw)
          const variant = option?.tone ? TONE_VARIANT[option.tone] : 'secondary'
          return (
            <Badge key={String(raw)} variant={variant}>
              {option?.label ?? String(raw)}
            </Badge>
          )
        })}
      </span>
    )
  }

  return values.map((raw) => optionOf(raw)?.label ?? String(raw)).join(', ')
}
