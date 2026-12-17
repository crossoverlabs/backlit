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

import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Round to a whole number regardless of `decimals`. For example, 3.7 displays as 4.
 */
export function IntegerValue({
  field,
  value,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: NumberFormatValueProps<Extract<NumberField, { format: 'integer' }>>): React.ReactNode {
  return (
    <NumberDisplay
      value={typeof value === 'number' ? value : null}
      format={{ maximumFractionDigits: 0 }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
