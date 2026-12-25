/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { hashKey, keepPreviousData, type Query, useQuery } from '@tanstack/react-query'
import type { EmbedNode, RawStateRecord, Slot } from '@usebacklit/protocol'

import { useScopeEmbedStates, useZoneScope } from '../scope.tsx'
import { useUrlStateContext } from '../state/url_state_provider.tsx'
import type { ZoneResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'
import { ZoneQueryAddress } from './zone_query_address.ts'

const NO_CONTENT: Slot = []

type ZoneQueryData = {
  readonly content: Slot
  readonly requestEmbedStates: Readonly<Record<string, RawStateRecord>>
}

/**
 * Return the mounted embed's ID, content, and request state. Keys off its
 * `e[embedId]` URL state slice so changes to `v` or sibling embeds never
 * refetch this zone.
 *
 * Uses `node.zone.slots.content` (via `initialData: null`) only when the parent
 * response was requested with the same `e[embedId]` state as the current URL.
 * Sends `x-backlit-embed-id` and `e[...]` on `GET /zones/...`, and cancels and
 * resets descendant zone queries scoped beneath it via `<ZoneScope>`.
 */
export function useZone(node: EmbedNode): ZoneResult {
  const { backlitClient, queryClient } = useData()
  const { stateQuery, getLatestStateQuery } = useUrlStateContext()
  const parentPrefix = useZoneScope()
  const parentEmbedStates = useScopeEmbedStates()
  const embedId = node.id
  const zoneAddress = node.zone.address
  const currentEmbedState = stateQuery.embedState(embedId)
  const parentEmbedState =
    parentEmbedStates !== null && Object.hasOwn(parentEmbedStates, embedId)
      ? parentEmbedStates[embedId]
      : null
  const shouldUseNodeContent = hashKey([parentEmbedState]) === hashKey([currentEmbedState])

  const scopePrefix = ZoneQueryAddress.scopePrefix(parentPrefix, embedId)
  const zoneQueryKey = new ZoneQueryAddress(zoneAddress).toQueryKey(scopePrefix, currentEmbedState)
  const isDescendant = (entry: Query) =>
    ZoneQueryAddress.isDescendantQuery(entry, scopePrefix, zoneQueryKey)

  const query = useQuery<ZoneQueryData | null>(
    {
      queryKey: zoneQueryKey,
      meta: { embedId, address: zoneAddress },
      ...(shouldUseNodeContent && { initialData: null }),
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
        queryClient.removeQueries({
          queryKey: scopePrefix,
          predicate: isDescendant,
          type: 'inactive',
        })
        queryClient.setQueriesData(
          { queryKey: scopePrefix, predicate: isDescendant, type: 'active' },
          null
        )
        return { content, requestEmbedStates: latestStateQuery.embedStates() }
      },
    },
    queryClient
  )
  const status = new QueryStatus(query)
  const content =
    query.data !== undefined && query.data !== null
      ? query.data.content
      : query.data === null
        ? node.zone.slots.content
        : NO_CONTENT

  return {
    id: embedId,
    content,
    state: status.state(),
    error: status.error(),
    requestEmbedStates: query.data?.requestEmbedStates ?? null,
  }
}
