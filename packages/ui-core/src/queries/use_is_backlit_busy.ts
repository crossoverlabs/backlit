/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useIsFetching, useIsMutating } from '@tanstack/react-query'

import { useRouter } from '../router/router_provider.tsx'
import { useData } from './data_provider.tsx'

/**
 * Return true while a query, mutation or navigation is in progress.
 */
export function useIsBacklitBusy(): boolean {
  const { queryClient } = useData()
  const fetchingQueryCount = useIsFetching(undefined, queryClient)
  const pendingMutationCount = useIsMutating(undefined, queryClient)
  const isNavigating = useRouter().useIsNavigating()

  return fetchingQueryCount + pendingMutationCount > 0 || isNavigating
}
