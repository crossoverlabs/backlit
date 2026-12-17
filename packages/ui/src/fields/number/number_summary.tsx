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
import { CompactNumberValue, NumberValue } from '@usebacklit/design-system'

import { NumberBarSummary } from './bar/number_bar_summary.tsx'
import { NumberFormatValue } from './number_format_value.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * Show the number in a list. A bar compares the value with `max`. If the
 * format and locale support an abbreviation for this number, the compact
 * variant shows it and displays the full number in a tooltip.
 * Missing or unknown variants use the plain variant. Show a dash for
 * nonnumeric values.
 */
export function NumberSummary({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'summary' }>>): React.ReactNode {
  const { prefix, suffix }: NumberPlainOptions = field

  switch (field.variant) {
    case 'bar':
      return <NumberBarSummary field={field} value={value} />
    case 'compact':
      return (
        <NumberFormatValue
          field={field}
          value={value}
          numberDisplay={CompactNumberValue}
          prefix={prefix}
          suffix={suffix}
        />
      )
    default:
      return (
        <NumberFormatValue
          field={field}
          value={value}
          numberDisplay={NumberValue}
          prefix={prefix}
          suffix={suffix}
        />
      )
  }
}
