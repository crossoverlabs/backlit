/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Tabs, TabsList, TabsTrigger } from '@backlit/shadcn-design-system'
import type { PeriodFilter } from '@backlit/contract'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `period` filter as a segmented control over its declared units.
 */
export function PeriodFilterControl({
  filter,
  value,
  onValueChange,
}: FilterControlProps<PeriodFilter>): React.ReactElement {
  return (
    <Tabs
      value={
        typeof value === 'string' && filter.units.includes(value as (typeof filter.units)[number])
          ? value
          : null
      }
      onValueChange={(next) => onValueChange(typeof next === 'string' ? next : '')}
    >
      <TabsList>
        {filter.units.map((unit) => (
          <TabsTrigger key={unit} value={unit} className="capitalize">
            {unit}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
