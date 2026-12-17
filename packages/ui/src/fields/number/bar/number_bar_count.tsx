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
 * Format the current value and maximum together, as in "4,200 / 12,480".
 * Apply the prefix and suffix once around the pair. Only the bar fill
 * uses the field’s tone.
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
      <NumberFormatValue
        field={countField}
        value={value}
        numberDisplay={NumberValue}
        prefix={prefix}
      />
      {' /'}{' '}
      <NumberFormatValue
        field={countField}
        value={field.max}
        numberDisplay={NumberValue}
        suffix={suffix}
      />
    </>
  )
}
