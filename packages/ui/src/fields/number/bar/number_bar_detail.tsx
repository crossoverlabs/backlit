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

import { CountBarDetail } from './count_bar_detail.tsx'
import { PercentBarDetail } from './percent_bar_detail.tsx'
import type { FieldValueProps } from '../../../types.ts'

/**
 * A number against `max` on the page of one record: the bar, the percentage,
 * and the count in the muted colour, such as "42% $4,200.00 / $10,000.00". A
 * percentage shows the percentage alone. A value that is not a number draws
 * as "—".
 */
export function NumberBarDetail({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }
  if (field.format === 'percent') {
    return <PercentBarDetail field={field} value={value} />
  }
  return <CountBarDetail field={field} value={value} />
}
