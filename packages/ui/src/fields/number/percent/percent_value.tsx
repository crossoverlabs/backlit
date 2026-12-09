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
import type { NumberText } from '../number_text.ts'
import type { FieldValueProps } from '../../../types.ts'

/**
 * A share of a whole. It shows the ratio with the sign of the locale: 0.0342
 * shows as "3.4%". With no `decimals`, it shows at most 1 fraction digit.
 */
export function PercentValue({
  field,
  value,
  text: Text,
  prefix,
  suffix,
}: FieldValueProps<Extract<NumberField, { format: 'percent' }>> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  const digits = new FractionDigits(field.decimals).toFormat() ?? { maximumFractionDigits: 1 }

  return (
    <Text
      value={typeof value === 'number' ? value : null}
      format={{ style: 'percent', ...digits }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
