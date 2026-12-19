/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import type { ManifestResult } from '../types.ts'
import { useData } from './data_provider.tsx'
import { RequestStatus } from './request_status.ts'
import { ResponseReader } from './response_reader.ts'
import { useIsRequestSlow } from './use_is_request_slow.ts'

/** The query key of the manifest. */
const MANIFEST_KEY = ['manifest']

/**
 * Gives the manifest of the app, with the state of its request. The
 * manifest loads one time, from `<endpoint>/manifest`.
 */
export function useManifest(): ManifestResult {
  const { endpoint, fetch, client } = useData()
  const [fetchGeneration, setFetchGeneration] = useState(0)
  const query = useQuery(
    {
      queryKey: MANIFEST_KEY,
      staleTime: Infinity,
      queryFn: async ({ signal }) => {
        setFetchGeneration((generation) => generation + 1)
        return new ResponseReader(await fetch(`${endpoint}/manifest`, { signal })).manifest()
      },
    },
    client
  )
  const status = new RequestStatus(query)

  return {
    manifest: query.data ?? null,
    state: status.state(),
    slow: useIsRequestSlow(query.isFetching ? 'manifest' : null, fetchGeneration),
    error: status.error(),
  }
}
