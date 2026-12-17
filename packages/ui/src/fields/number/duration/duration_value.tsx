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
import { DurationValue as DurationText } from '@usebacklit/design-system'

import { Duration } from './duration.ts'
import type { FieldValueProps } from '../../../types.ts'

/**
 * A length of time in seconds, or in milliseconds with
 * `storedUnit: 'millisecond'`. It shows each unit that is not zero, in the
 * narrow style of `Intl.DurationFormat`: 187,450 shows as "2d 4h 4m 10s",
 * and 0 as "0s".
 */
export function DurationValue({
  field,
  value,
  prefix,
  suffix,
}: FieldValueProps<Extract<NumberField, { format: 'duration' }>> & {
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  if (typeof value !== 'number') {
    return <DurationText value={null} />
  }

  const duration = new Duration(value, field)
  return (
    <DurationText
      value={duration.toParts()}
      format={duration.toFormat()}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
