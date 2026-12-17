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
 * True while a Backlit request or a navigation of the router adapter is
 * pending, for the one progress bar of the shell.
 */
export function useProgress(): boolean {
  const { client } = useData()
  const fetching = useIsFetching(undefined, client)
  const mutating = useIsMutating(undefined, client)
  const pending = useRouter().usePending()

  return fetching + mutating > 0 || pending
}
