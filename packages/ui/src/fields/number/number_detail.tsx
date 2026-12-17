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

import { NumberBarDetail } from './bar/number_bar_detail.tsx'
import { NumberFormatValue } from './number_format_value.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * Show a number on a record’s detail page. A bar compares the value with
 * `max`. Missing or unknown variants use the plain variant. Show a dash
 * for nonnumeric values.
 */
export function NumberDetail({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'detail' }>>): React.ReactNode {
  const { prefix, suffix }: NumberPlainOptions = field

  switch (field.variant) {
    case 'bar':
      return <NumberBarDetail field={field} value={value} />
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
