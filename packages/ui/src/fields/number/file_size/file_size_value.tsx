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
 * A size in bytes. It shows in the largest unit that keeps the number at 1
 * or more, with 3 significant digits: 2,450,000 shows as "2.45 MB", and
 * 2.34 MB with `binary`.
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
      value={size.toShown()}
      format={size.toFormat()}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
