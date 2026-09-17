/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { ToggleFilter } from '@backlit/contract'
import { Tabs, TabsList, TabsTrigger } from '@backlit/shadcn-design-system'

import type { FilterControlProps } from '../types.ts'

/**
 * Edits a `toggle` filter as a segmented control with three positions. The
 * first position is not filtering at all, and it reports an empty value so
 * the filter's key is removed rather than written.
 */
export function ToggleFilterControl({
  value,
  onValueChange,
}: FilterControlProps<ToggleFilter>): React.ReactElement {
  const flag = typeof value === 'string' ? value : ''
  const position =
    flag === 'true' || flag === '1' ? 'yes' : flag === 'false' || flag === '0' ? 'no' : 'any'

  return (
    <Tabs
      value={position}
      onValueChange={(next) =>
        onValueChange(next === 'yes' ? 'true' : next === 'no' ? 'false' : '')
      }
    >
      <TabsList>
        <TabsTrigger value="any">All</TabsTrigger>
        <TabsTrigger value="yes">Yes</TabsTrigger>
        <TabsTrigger value="no">No</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
