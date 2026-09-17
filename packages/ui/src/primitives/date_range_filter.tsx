/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Input } from '@backlit/shadcn-design-system'
import type { DateRangeFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `date-range` filter as two date inputs. The value is the range's
 * written form, `<from>..<to>` with either end open; both ends empty report
 * an empty value, so the filter's key is removed rather than written.
 */
export function DateRangeFilterControl({
  filter,
  value,
  onValueChange,
}: FilterControlProps<DateRangeFilter>): React.ReactElement {
  const sides = (typeof value === 'string' ? value : '').split('..')
  const [from = '', to = ''] = sides.length === 2 ? sides : ['', '']
  const change = (nextFrom: string, nextTo: string) =>
    onValueChange(nextFrom === '' && nextTo === '' ? '' : `${nextFrom}..${nextTo}`)

  return (
    <div className="flex items-center gap-2">
      <Input
        type="date"
        aria-label={`${filter.label} from`}
        className="min-w-0 flex-1"
        value={from}
        onChange={(event) => change(event.target.value, to)}
      />
      <span className="shrink-0 text-muted-foreground">–</span>
      <Input
        type="date"
        aria-label={`${filter.label} to`}
        className="min-w-0 flex-1"
        value={to}
        onChange={(event) => change(from, event.target.value)}
      />
    </div>
  )
}
