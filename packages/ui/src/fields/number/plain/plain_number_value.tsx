/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberPlainOptions } from '@usebacklit/protocol'

import { FractionDigits } from '../fraction_digits.ts'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Show up to three decimal places unless the field specifies `decimals`.
 */
export function PlainNumberValue({
  field,
  value,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: NumberFormatValueProps): React.ReactNode {
  const { decimals, tone }: NumberPlainOptions = field

  return (
    <NumberDisplay
      value={typeof value === 'number' ? value : null}
      format={new FractionDigits(decimals).toFormat()}
      tone={tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
