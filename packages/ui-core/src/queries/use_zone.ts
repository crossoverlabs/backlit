/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { type Query, useQuery } from '@tanstack/react-query'
import type { Slot, ZoneNode } from '@usebacklit/protocol'

import type { ContentResult } from '../types.ts'
import { useZoneScope } from '../zone_scope.tsx'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'

/**
 * Return the zone content and request state. Renders the parent's inline
 * content immediately without fetching, and refreshes independently from
 * `<endpoint>/zones/<resource>/<zone>/<args...>` when invalidated.
 *
 * Refreshing a parent zone cancels and resets only its descendant zones
 * scoped beneath it via `<ZoneScope>`.
 */
export function useZone(node: ZoneNode): ContentResult {
  const { backlitClient, queryClient } = useData()
  const parentPrefix = useZoneScope()
  const key = [...parentPrefix, node.id]
  const isDescendant = (entry: Query) => entry.queryKey.length > key.length

  const query = useQuery(
    {
      queryKey: key,
      meta: { zoneId: node.id },
      initialData: null as Slot | null,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        await queryClient.cancelQueries({ queryKey: key, predicate: isDescendant })
        const content = await backlitClient.getZone(node, signal)
        queryClient.setQueriesData({ queryKey: key, predicate: isDescendant }, null)
        return content
      },
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    content: query.data ?? node.slots.content,
    state: status.state(),
    error: status.error(),
  }
}
