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
import { QueryStatus } from './query_status.ts'

/** The content of a view before its first response. */
const NO_CONTENT: Slot = []

/**
 * Return the view content and request state. Pass null to skip the request.
 * Keep the previous content visible while the new view loads. Leaving the
 * view cancels its pending request.
 *
 * Starting a view fetch cancels any in-flight zone requests, and a successful
 * response resets zone query overrides so zones render the new parent tree.
 */
export function useView(address: ViewTargetAddress | null): ContentResult {
  const { backlitClient, queryClient } = useData()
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
              await queryClient.cancelQueries({ queryKey: ['zone'] })
              const content = await backlitClient.getView(address, signal)
              queryClient.setQueriesData({ queryKey: ['zone'] }, null)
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
