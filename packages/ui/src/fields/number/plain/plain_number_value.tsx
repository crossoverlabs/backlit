/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'

import { FractionDigits } from '../fraction_digits.ts'
import type { NumberText } from '../number_text.ts'
import type { FieldValueProps } from '../../../types.ts'

/** A number with no format. With no `decimals`, it shows up to 3 fraction digits. */
export function PlainNumberValue({
  field,
  value,
  text: Text,
  prefix,
  suffix,
}: FieldValueProps<NumberField> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  const { decimals, tone }: NumberPlainOptions = field

  return (
    <Text
      value={typeof value === 'number' ? value : null}
      format={new FractionDigits(decimals).toFormat()}
      tone={tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
