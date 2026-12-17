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
import { NumberValue } from '@usebacklit/design-system'

import { FileSize } from './file_size.ts'
import type { FieldValueProps } from '../../../types.ts'

/**
 * Display bytes in a suitable unit. By default, 2,450,000 bytes appears as "2.45
 * MB", or "2.34 MB" with `binary` enabled.
 */
export function FileSizeValue({
  field,
  value,
  prefix,
  suffix,
}: FieldValueProps<Extract<NumberField, { format: 'fileSize' }>> & {
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  const size = new FileSize(value, field)
  return (
    <NumberValue
      value={size.toScaledSize()}
      format={size.toFormat()}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
