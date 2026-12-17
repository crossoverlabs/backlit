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
import { NumberValue } from '@usebacklit/design-system'

import { NumberFormatValue } from '../number_format_value.tsx'

/**
 * The count of a bar: the value and `max` in the format of the field, joined
 * by " / ", such as "$4,200.00 / $10,000.00". The tone colours only the fill
 * of the bar, so the count leaves the tone of the field out. The free text
 * wraps the count once: the prefix goes before the value, and the suffix
 * after `max`, such as "approx. 4,200 / 12,480 sets".
 */
export function NumberBarCount({
  field,
  value,
}: {
  field: NumberField
  value: number
}): React.ReactNode {
  const { prefix, suffix }: NumberPlainOptions = field
  const countField = { ...field }
  if ('tone' in countField) {
    delete countField.tone
  }

  return (
    <>
      <NumberFormatValue field={countField} value={value} text={NumberValue} prefix={prefix} /> /{' '}
      <NumberFormatValue field={countField} value={field.max} text={NumberValue} suffix={suffix} />
    </>
  )
}
