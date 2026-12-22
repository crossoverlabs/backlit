/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback } from 'react'

import type { RefreshTarget } from '../types.ts'
import { useData } from './data_provider.tsx'
import { ZoneQueryAddress } from './zone_query_address.ts'

/**
 * Gives a function that reloads views and zones, with the meaning of the
 * `refresh` response (decision 0047).
 *
 * - With no target, it reloads the views on the page.
 * - With `{ zoneId }`, it reloads the single mounted zone instance with that ID.
 * - With `{ zones }`, it reloads every mounted zone matching any address at any nesting depth.
 * - With a view address, it reloads that view.
 *
 * The returned promise resolves when the reloaded content has come. A
 * second refresh of a view or a zone cancels its running request.
 */
export function useRefresh(): (target?: RefreshTarget) => Promise<void> {
  const { queryClient } = useData()

  return useCallback(
    async (target?: RefreshTarget) => {
      if (target === undefined) {
        await queryClient.invalidateQueries({ queryKey: ['view'] })
        return
      }
      if ('zoneId' in target) {
        await queryClient.invalidateQueries({
          type: 'active',
          predicate: (query) => query.meta?.instanceId === target.zoneId,
        })
        return
      }
      if ('zones' in target) {
        if (target.zones.length === 0) {
          return
        }
        const targetAddresses = target.zones.map((address) => new ZoneQueryAddress(address))
        await queryClient.invalidateQueries({
          type: 'active',
          predicate: (query) =>
            targetAddresses.some((targetAddress) => targetAddress.matches(query.meta?.address)),
        })
        return
      }
      await queryClient.invalidateQueries({
        queryKey: ['view', target.resource, target.view, ...(target.args ?? [])],
        exact: true,
      })
    },
    [queryClient]
  )
}
