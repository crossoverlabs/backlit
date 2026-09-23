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

import { Badge, Indicator, INDICATOR_HUES } from '@backlit/shadcn-design-system'
import type { FieldPrimitiveProps } from '../types.ts'
import { indicatorHueOf } from '../utils.ts'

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

  // A mark before each label ([[0200]]): the option's tone, or a hue derived
  // from the option's value when it has none. An untoned option gets a hue
  // and not neutral, because a neutral mark on every option shows nothing.
  if (field.displayVariant === 'indicator') {
    return (
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        {values.map((raw) => {
          const option = optionOf(raw)
          const hue =
            option?.tone === undefined ? indicatorHueOf(String(raw), INDICATOR_HUES) : undefined
          return (
            <span
              key={String(raw)}
              className="inline-flex items-center gap-2"
              data-slot="indicator-value"
            >
              <Indicator tone={option?.tone} hue={hue} />
              {option?.label ?? String(raw)}
            </span>
          )
        })}
      </span>
    )
  }

  return values.map((raw) => optionOf(raw)?.label ?? String(raw)).join(', ')
}
