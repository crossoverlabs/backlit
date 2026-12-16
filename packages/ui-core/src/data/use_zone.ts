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

import type { ContentResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { RequestStatus } from './request_status.ts'
import { ResponseReader } from './response_reader.ts'
import { useSlow } from './use_slow.ts'

/** The header that names the zone node that the client refreshes. */
const ZONE_ID_HEADER = 'x-backlit-zone-id'

/**
 * Gives the content of the zone `node`, with the state of its request. Its
 * first content comes inline in the node, from the response of its parent,
 * with no request. The zone loads alone from
 * `<endpoint>/zones/<resource>/<zone>/<args...>` when it is refreshed, and
 * takes new content when its parent loads again.
 *
 * When its request starts, it cancels the running requests of the zones in
 * its old content. When its response comes, each nested zone takes the new
 * content, unless the zone is loading or got its content after the request
 * started.
 */
export function useZone(node: ZoneNode): ContentResult {
  const { endpoint, fetch, client, zones } = useData()
  const key = zones.keyOf(node.id)
  const query = useQuery(
    {
      queryKey: key,
      initialData: node.slots.content,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        const finish = zones.startFetch(node.id)
        try {
          const startedAt = await zones.cancelNested(client.getQueryData(key))
          const { resource, zone, args = [] } = node.address
          const url = [
            endpoint,
            'zones',
            ...[resource, zone, ...args].map(encodeURIComponent),
          ].join('/')
          const response = await fetch(url, { signal, headers: { [ZONE_ID_HEADER]: node.id } })
          const content = await new ResponseReader(response).zoneContent()
          zones.seedNested(content, startedAt)
          return content
        } finally {
          finish()
        }
      },
    },
    client
  )
  const status = new RequestStatus(query)

  return {
    content: query.data,
    state: status.state(),
    slow: useSlow(query.isFetching ? node.id : null),
    error: status.error(),
  }
}
