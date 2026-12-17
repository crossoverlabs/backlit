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

import type { ContentResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { RequestStatus } from './request_status.ts'
import { ResponseReader } from './response_reader.ts'
import { useSlow } from './use_slow.ts'
import { ViewPath } from './view_path.ts'

/** The content of a view before its first response. */
const NO_CONTENT: Slot = []

/**
 * Gives the content of the view at `address`, with the state of its
 * request. `null` loads nothing. A new address loads its view, and the old
 * content shows until the new content comes. A view that the person leaves
 * before it loads aborts its request.
 *
 * When the request starts, it cancels the running requests of the zones in
 * the old content. When its response comes, each nested zone takes the new
 * content, unless the zone is loading or got its content after the request
 * started.
 */
export function useView(address: ViewTargetAddress | null): ContentResult {
  const { endpoint, fetch, client, zones } = useData()
  const key =
    address === null ? ['view'] : ['view', address.resource, address.view, ...(address.args ?? [])]
  const query = useQuery(
    {
      queryKey: key,
      placeholderData: keepPreviousData,
      queryFn:
        address === null
          ? skipToken
          : async ({ signal }) => {
              const startedAt = await zones.cancelNested(client.getQueryData<Slot>(key))
              const url = new ViewPath(`${endpoint}/views`).pathOf(address)
              const content = await new ResponseReader(await fetch(url, { signal })).viewContent()
              zones.seedNested(content, startedAt)
              return content
            },
    },
    client
  )
  const status = new RequestStatus(query)

  return {
    content: query.data ?? NO_CONTENT,
    state: status.state(),
    slow: useSlow(query.isFetching ? JSON.stringify(key) : null),
    error: status.error(),
  }
}
