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
 * A number on the page of one record. It chooses by the variant, and the component of
 * the variant chooses by the format. `bar` draws the value against `max`.
 * `plain` is the default, and a variant that this component does not know
 * draws as `plain`. A value that is not a number draws as "—".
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
          text={NumberValue}
          prefix={prefix}
          suffix={suffix}
        />
      )
  }
}
