/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { keepPreviousData, type Query, useQuery } from '@tanstack/react-query'
import type { EmbedNode } from '@usebacklit/protocol'
import { useState } from 'react'

import { useZoneScope } from '../scope.tsx'
import { useUrlStateContext } from '../state/url_state_provider.tsx'
import type { ZoneResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'
import { ZoneQueryAddress } from './zone_query_address.ts'

/**
 * Return the mounted embed's ID, content, and request state. Keys off its
 * `e[embedId]` URL state slice so changes to `v` or sibling embeds never
 * refetch this zone.
 *
 * Seeds `node.zone.slots.content` into TanStack Query only for the exact
 * `(embedId, address, embedStateAtRender)` key with `placeholderData: keepPreviousData`
 * so state changes always fetch and browser Back never serves stale inline
 * content. Sends `x-backlit-embed-id` and `e[...]` on `GET /zones/...`, and
 * cancels and removes descendant zone queries scoped beneath it via `<ZoneScope>`.
 */
export function useZone(node: EmbedNode): ZoneResult {
  const { backlitClient, queryClient, zoneSeeds } = useData()
  const { stateQuery, getLatestStateQuery } = useUrlStateContext()
  const parentPrefix = useZoneScope()
  const embedId = node.id
  const zoneAddress = node.zone.address
  const inlineContent = node.zone.slots.content
  const embedStateKey = stateQuery.embedStateKey(embedId)
  const [mountEmbedStateKey] = useState(() => embedStateKey)
  const seededEmbedStateKey = zoneSeeds.stateKeyFor(inlineContent) ?? mountEmbedStateKey
  const isMatchingSeed = seededEmbedStateKey === embedStateKey

  const scopePrefix = ZoneQueryAddress.scopePrefix(parentPrefix, embedId)
  const zoneQueryKey = new ZoneQueryAddress(zoneAddress).toQueryKey(scopePrefix, embedStateKey)
  const isDescendant = (entry: Query) =>
    ZoneQueryAddress.isDescendantQuery(entry, scopePrefix, zoneQueryKey)

  const query = useQuery(
    {
      queryKey: zoneQueryKey,
      meta: { embedId, address: zoneAddress },
      structuralSharing: false,
      ...(isMatchingSeed && { initialData: inlineContent }),
      placeholderData: keepPreviousData,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        const latestStateQuery = getLatestStateQuery()
        await queryClient.cancelQueries({ queryKey: scopePrefix, predicate: isDescendant })
        const content = await backlitClient.getZone(
          zoneAddress,
          embedId,
          latestStateQuery.toZoneRequestSearch(),
          signal
        )
        zoneSeeds.recordSlotSeeds(content, latestStateQuery)
        queryClient.removeQueries({ queryKey: scopePrefix, predicate: isDescendant })
        return content
      },
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    id: embedId,
    content: query.data ?? inlineContent,
    state: status.state(),
    error: status.error(),
  }
}
