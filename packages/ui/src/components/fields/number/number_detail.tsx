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
 * Show a number on a record’s detail page. Supports `bar` and default plain
 * variants. Shows a dash for nonnumeric values.
 */
export function NumberDetail({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'detail' }>>): React.ReactNode {
  if (field.variant === 'bar') {
    return <NumberBar field={field} value={value} mode="detail" />
  }

  const { prefix, suffix }: NumberPlainOptions = field
  return <NumberFormatValue field={field} value={value} prefix={prefix} suffix={suffix} />
}
