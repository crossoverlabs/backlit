/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import type { Slot, ViewAddress } from '@usebacklit/protocol'

import { useUrlStateContext } from '../state/url_state_provider.tsx'
import type { ContentResult } from '../types.ts'
import { UrlBuilder } from '../url_builder.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'
import { ZoneQueryAddress } from './zone_query_address.ts'

/** The content of a view before its first response. */
const NO_CONTENT: Slot = []

/**
 * Return the view content and request state. Pass null to skip the request.
 * Keys off the `v` URL state slice so changes to `e[...]` or foreign query
 * params never refetch the view, while sending both `v` and `e` (omitting
 * foreign params) on `GET /views/...`.
 *
 * Keep the previous content visible while the new view loads. Starting a view
 * fetch cancels any in-flight zone requests, and a successful response removes
 * cached zone entries so newly rendered embeds seed cleanly.
 */
export function useView(address: ViewAddress | null): ContentResult {
  const { backlitClient, queryClient, zoneSeeds } = useData()
  const { stateQuery, getLatestStateQuery } = useUrlStateContext()
  const viewStateKey = stateQuery.viewStateKey()
  const key =
    address === null ? ['view'] : ['view', new UrlBuilder().viewPath(address), viewStateKey]
  const query = useQuery(
    {
      queryKey: key,
      structuralSharing: false,
      ...(address !== null && { placeholderData: keepPreviousData }),
      queryFn:
        address === null
          ? skipToken
          : async ({ signal }) => {
              const latestStateQuery = getLatestStateQuery()
              await queryClient.cancelQueries({ queryKey: ZoneQueryAddress.rootQueryKey })
              const content = await backlitClient.getView(
                address,
                latestStateQuery.toViewRequestSearch(),
                signal
              )
              zoneSeeds.recordSlotSeeds(content, latestStateQuery)
              queryClient.removeQueries({ queryKey: ZoneQueryAddress.rootQueryKey })
              return content
            },
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    content: query.data ?? NO_CONTENT,
    state: status.state(),
    error: status.error(),
  }
}
