/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { type Query, useQuery } from '@tanstack/react-query'
import type { EmbedNode, Slot } from '@usebacklit/protocol'
import { useId } from 'react'

import { useZoneScope } from '../scope.tsx'
import type { ZoneResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'
import { ZoneQueryAddress } from './zone_query_address.ts'

/**
 * Return the zone's client instance ID, content, and request state. Renders
 * the parent's inline content immediately without fetching, and refreshes
 * independently from `<endpoint>/zones/<resource>/<zone>/<args...>` when
 * invalidated by instance ID or address.
 *
 * Refreshing a parent zone cancels and resets only its descendant zones
 * scoped beneath it via `<ZoneScope>`.
 */
export function useZone(node: EmbedNode): ZoneResult {
  const { backlitClient, queryClient } = useData()
  const instanceId = useId()
  const parentPrefix = useZoneScope()
  const scopePrefix = ZoneQueryAddress.scopePrefix(parentPrefix, instanceId)
  const zoneQueryKey = new ZoneQueryAddress(node.address).toQueryKey(scopePrefix)
  const isDescendant = (entry: Query) =>
    ZoneQueryAddress.isDescendantQuery(entry, scopePrefix, zoneQueryKey)

  const query = useQuery(
    {
      queryKey: zoneQueryKey,
      meta: { instanceId, address: node.address },
      initialData: null as Slot | null,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        await queryClient.cancelQueries({ queryKey: scopePrefix, predicate: isDescendant })
        const content = await backlitClient.getZone(node.address, signal)
        queryClient.setQueriesData({ queryKey: scopePrefix, predicate: isDescendant }, null)
        return content
      },
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    id: instanceId,
    content: query.data ?? node.slots.content,
    state: status.state(),
    error: status.error(),
  }
}
