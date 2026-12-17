/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { FractionDigits } from '../fraction_digits.ts'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Format the ratio as a percentage. By default, show at most one decimal
 * place, so 0.0342 displays as "3.4%" in en-US.
 */
export function PercentValue({
  field,
  value,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: NumberFormatValueProps<Extract<NumberField, { format: 'percent' }>>): React.ReactNode {
  const fractionDigitOptions = new FractionDigits(field.decimals).toFormat({
    maximumFractionDigits: 1,
  })

  return (
    <NumberDisplay
      value={typeof value === 'number' ? value : null}
      format={{ style: 'percent', ...fractionDigitOptions }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
