/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useQuery } from '@tanstack/react-query'

import type { ManifestResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { QueryStatus } from './query_status.ts'

/** The query key of the manifest. */
const MANIFEST_KEY = ['manifest']

/**
 * Gives the manifest of the app, with the state of its request. The
 * manifest loads one time, from `<endpoint>/manifest`.
 */
export function useManifest(): ManifestResult {
  const { backlitClient, queryClient } = useData()
  const query = useQuery(
    {
      queryKey: MANIFEST_KEY,
      staleTime: Infinity,
      queryFn: ({ signal }) => backlitClient.getManifest(signal),
    },
    queryClient
  )
  const status = new QueryStatus(query)

  return {
    manifest: query.data ?? null,
    state: status.state(),
    error: status.error(),
  }
}
