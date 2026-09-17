/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { EnumField, Tone } from '@backlit/contract'

import { Badge } from '@backlit/shadcn-design-system'
import type { FieldPrimitiveProps } from '../types.ts'

/**
 * Maps the meaning an enum option declares — success, danger and so on — to the
 * badge style that shows it. An option that declares none falls through to the
 * plain secondary badge.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
} as const satisfies Record<Tone, string>

/**
 * Renders an enum field by showing the label of the matching option rather than
 * the stored value. A field holding several values renders all of them.
 *
 * A field asking to be shown as a badge gets one per value, coloured by the
 * meaning that option declared; otherwise the labels are joined as text. A value
 * matching no declared option is printed as it is.
 */
export function EnumDisplay({ field, value }: FieldPrimitiveProps<EnumField>): React.ReactNode {
  if (value === null || value === undefined) {
    return ''
  }

  const values = Array.isArray(value) ? value : [value]
  const optionOf = (raw: unknown) => field.options.find((option) => option.value === raw)

  if (field.displayVariant === 'badge') {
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
