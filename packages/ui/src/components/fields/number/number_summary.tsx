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

import type { FieldValueProps } from '../../../types.ts'
import { NumberBar } from './number_bar.tsx'
import { NumberFormatValue } from './number_format_value.tsx'

/**
 * Show a number in a list. Supports `bar`, `compact`, and default plain
 * variants. Shows a dash for nonnumeric values.
 */
export function NumberSummary({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'summary' }>>): React.ReactNode {
  if (field.variant === 'bar') {
    return <NumberBar field={field} value={value} mode="summary" />
  }

  const { prefix, suffix }: NumberPlainOptions = field
  return (
    <NumberFormatValue
      field={field}
      value={value}
      compact={field.variant === 'compact'}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
