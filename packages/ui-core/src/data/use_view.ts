/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query'
import type { Slot, ViewTargetAddress } from '@usebacklit/protocol'
import { useState } from 'react'

import type { ContentResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { RequestStatus } from './request_status.ts'
import { ResponseReader } from './response_reader.ts'
import { useIsRequestSlow } from './use_is_request_slow.ts'
import { ViewPath } from './view_path.ts'

/** The content of a view before its first response. */
const NO_CONTENT: Slot = []

/**
 * Return the view content and request state. Pass null to skip the request.
 * Keep the previous content visible while the new view loads. Leaving the
 * view cancels its pending request.
 *
 * The new response updates nested zones unless they are still loading or
 * received newer data after the view request started.
 */
export function useView(address: ViewTargetAddress | null): ContentResult {
  const { endpoint, fetch, client, zones } = useData()
  const [fetchGeneration, setFetchGeneration] = useState(0)
  const key =
    address === null ? ['view'] : ['view', address.resource, address.view, ...(address.args ?? [])]
  const query = useQuery(
    {
      queryKey: key,
      ...(address !== null && { placeholderData: keepPreviousData }),
      queryFn:
        address === null
          ? skipToken
          : async ({ signal }) => {
              setFetchGeneration((generation) => generation + 1)
              const startedAtMilliseconds = await zones.cancelChildZoneRequests(
                client.getQueryData<Slot>(key)
              )
              const url = new ViewPath(`${endpoint}/views`).pathOf(address)
              const content = await new ResponseReader(await fetch(url, { signal })).viewContent()
              zones.cacheNestedZones(content, startedAtMilliseconds)
              return content
            },
    },
    client
  )
  const status = new RequestStatus(query)

  return {
    content: query.data ?? NO_CONTENT,
    state: status.state(),
    slow: useIsRequestSlow(query.isFetching ? JSON.stringify(key) : null, fetchGeneration),
    error: status.error(),
  }
}
