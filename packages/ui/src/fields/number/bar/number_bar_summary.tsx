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

import { CountBarSummary } from './count_bar_summary.tsx'
import { PercentBarSummary } from './percent_bar_summary.tsx'
import type { FieldValueProps } from '../../../types.ts'

/**
 * A number against `max` in a list-style view: only the bar. A tooltip shows
 * the percentage and the count, such as "42% · $4,200.00 / $10,000.00". A
 * percentage shows the percentage alone. A value that is not a number draws
 * as "—".
 */
export function NumberBarSummary({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }
  if (field.format === 'percent') {
    return <PercentBarSummary field={field} value={value} />
  }
  return <CountBarSummary field={field} value={value} />
}
