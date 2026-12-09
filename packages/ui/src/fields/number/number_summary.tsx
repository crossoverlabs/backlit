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
 * A number in a list-style view. It chooses by the variant, and the component of
 * the variant chooses by the format. `bar` draws the value against `max`.
 * `compact` draws the short form, such as "12.5K", with the full value in a
 * tooltip. `plain` is the default, and a variant that this component does not
 * know draws as `plain`. A value that is not a number draws as "—".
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
          text={CompactNumberValue}
          prefix={prefix}
          suffix={suffix}
        />
      )
    default:
      return (
        <NumberFormatValue
          field={field}
          value={value}
          text={NumberValue}
          prefix={prefix}
          suffix={suffix}
        />
      )
  }
}
