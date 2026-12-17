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

import type { NumberFormatValueProps } from '../number_text.ts'

/** A whole number. It shows no fraction digits, and ignores `decimals`: 3.7 shows as "4". */
export function IntegerValue({
  field,
  value,
  text: Text,
  prefix,
  suffix,
}: NumberFormatValueProps<Extract<NumberField, { format: 'integer' }>>): React.ReactNode {
  return (
    <Text
      value={typeof value === 'number' ? value : null}
      format={{ maximumFractionDigits: 0 }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
