/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useQuery } from '@tanstack/react-query'

import { useBacklit } from './context.ts'

/**
 * Loads the app-shell manifest. It changes rarely, so it is held indefinitely
 * and shared by every part that reads it — one request backs the whole shell.
 */
export function useManifest() {
  const { client } = useBacklit()

  return useQuery({
    queryKey: ['backlit', 'manifest'],
    queryFn: () => client.getManifest(),
    staleTime: Infinity,
  })
}

/**
 * Loads a view node by address. The data is `null` when the view does not exist
 * — the not-found the outlet renders — which is distinct from a query error.
 *
 * There is no cross-navigation `keepPreviousData` here yet: without zone state,
 * an address change is always a different view, which should drop to a skeleton.
 * Keeping the previous view arrives with the state that makes it meaningful.
 */
export function useView(resource: string, view: string) {
  const { client } = useBacklit()

  return useQuery({
    queryKey: ['backlit', 'view', resource, view],
    queryFn: () => client.getView(resource, view),
  })
}
