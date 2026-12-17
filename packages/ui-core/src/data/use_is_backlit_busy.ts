/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useIsFetching, useIsMutating } from '@tanstack/react-query'

import { useRouter } from '../router/router.tsx'
import { useData } from './data_provider.tsx'

/**
 * Return true while a query, mutation or navigation is in progress.
 */
export function useIsBacklitBusy(): boolean {
  const { client } = useData()
  const fetchingQueryCount = useIsFetching(undefined, client)
  const pendingMutationCount = useIsMutating(undefined, client)
  const isNavigationPending = useRouter().usePending()

  return fetchingQueryCount + pendingMutationCount > 0 || isNavigationPending
}
