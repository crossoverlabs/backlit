/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useQuery } from '@tanstack/react-query'
import type { ZoneNode } from '@usebacklit/protocol'
import { useState } from 'react'

import type { ContentResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { RequestStatus } from './request_status.ts'
import { ResponseReader } from './response_reader.ts'
import { useIsRequestSlow } from './use_is_request_slow.ts'

/** The header that names the zone node that the client refreshes. */
const ZONE_ID_HEADER = 'x-backlit-zone-id'

/**
 * Return the zone content and request state. Start with the content supplied
 * by the parent. Refresh the zone independently by requesting
 * `<endpoint>/zones/<resource>/<zone>/<args...>`.
 *
 * The response updates nested zones unless they are still loading or
 * received newer data after this request started.
 */
export function useZone(node: ZoneNode): ContentResult {
  const { endpoint, fetch, client, zones } = useData()
  const [fetchGeneration, setFetchGeneration] = useState(0)
  const key = zones.keyOf(node.id)
  const query = useQuery(
    {
      queryKey: key,
      initialData: node.slots.content,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        setFetchGeneration((generation) => generation + 1)
        const finishZoneFetch = zones.startFetch(node.id)
        try {
          const startedAtMilliseconds = await zones.cancelChildZoneRequests(
            client.getQueryData(key)
          )
          const { resource, zone, args = [] } = node.address
          const url = [
            endpoint,
            'zones',
            ...[resource, zone, ...args].map(encodeURIComponent),
          ].join('/')
          const response = await fetch(url, { signal, headers: { [ZONE_ID_HEADER]: node.id } })
          const content = await new ResponseReader(response).zoneContent()
          zones.cacheNestedZones(content, startedAtMilliseconds)
          return content
        } finally {
          finishZoneFetch()
        }
      },
    },
    client
  )
  const status = new RequestStatus(query)

  return {
    content: query.data,
    state: status.state(),
    slow: useIsRequestSlow(query.isFetching ? node.id : null, fetchGeneration),
    error: status.error(),
  }
}
