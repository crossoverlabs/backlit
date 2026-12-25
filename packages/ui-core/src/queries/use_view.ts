/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import type { RawStateRecord, Slot, ViewAddress } from '@usebacklit/protocol'

import { useUrlStateContext } from '../state/url_state_provider.tsx'
import type { ContentResult } from '../types.ts'
import { UrlBuilder } from '../url_builder.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'
import { ZoneQueryAddress } from './zone_query_address.ts'

const NO_CONTENT: Slot = []

type ViewQueryData = {
  readonly content: Slot
  readonly requestEmbedStates: Readonly<Record<string, RawStateRecord>>
}

/**
 * Return the view content and request state. Pass null to skip the request.
 * Keys off the `v` URL state slice so changes to `e[...]` or foreign query
 * params never refetch the view, while sending both `v` and `e` (omitting
 * foreign params) on `GET /views/...`.
 *
 * Keep the previous content visible while the new view loads. Starting a view
 * fetch cancels any in-flight zone requests, and a successful response removes
 * cached zone entries so embeds render fresh content.
 */
export function useView(address: ViewAddress | null): ContentResult {
  const { backlitClient, queryClient } = useData()
  const { stateQuery, getLatestStateQuery } = useUrlStateContext()
  const viewState = stateQuery.viewState()
  const key = address === null ? ['view'] : ['view', new UrlBuilder().viewPath(address), viewState]
  const query = useQuery<ViewQueryData>(
    {
      queryKey: key,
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
              queryClient.removeQueries({
                queryKey: ZoneQueryAddress.rootQueryKey,
                type: 'inactive',
              })
              queryClient.setQueriesData(
                { queryKey: ZoneQueryAddress.rootQueryKey, type: 'active' },
                null
              )
              return { content, requestEmbedStates: latestStateQuery.embedStates() }
            },
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    content: query.data?.content ?? NO_CONTENT,
    state: status.state(),
    error: status.error(),
    requestEmbedStates: query.data?.requestEmbedStates ?? null,
  }
}
