/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { QueryClient } from '@tanstack/react-query'
import type React from 'react'
import { createContext, use, useEffect, useMemo, useState } from 'react'

import { E_MISSING_DATA_PROVIDER } from '../errors.ts'
import type { DataProviderProps } from '../types.ts'
import { BacklitClient } from './backlit_client.ts'
import { ZoneSeedRegistry } from './zone_seed_registry.ts'

/** API client, query cache, and embed seed registry shared by query hooks. */
type DataConfig = {
  backlitClient: BacklitClient
  queryClient: QueryClient
  zoneSeeds: ZoneSeedRegistry
}

const DataContext = createContext<DataConfig | null>(null)

/** Mount the provider’s TanStack Query client while mounted and unmount on cleanup. */
function useMountedQueryClient(queryClient: QueryClient): void {
  useEffect(() => {
    queryClient.mount()
    return () => {
      queryClient.unmount()
    }
  }, [queryClient])
}

/**
 * Gives the query hooks below it access to the Backlit server: `useManifest`,
 * `useView`, `useZone`, `useRefresh` and `useIsBacklitBusy`. It holds one
 * private TanStack `QueryClient`. Queries reload only when navigation changes,
 * a hook mounts, or `useRefresh` invalidates them.
 */
export function DataProvider({ endpoint, fetch, children }: DataProviderProps): React.ReactElement {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
        },
      })
  )
  const [zoneSeeds] = useState(() => new ZoneSeedRegistry())
  useMountedQueryClient(queryClient)

  const config = useMemo<DataConfig>(
    () => ({
      backlitClient: new BacklitClient(endpoint, fetch),
      queryClient,
      zoneSeeds,
    }),
    [endpoint, fetch, queryClient, zoneSeeds]
  )

  return <DataContext value={config}>{children}</DataContext>
}

/**
 * Gives the config of the nearest `DataProvider`. Outside a provider, it
 * throws `E_MISSING_DATA_PROVIDER`.
 */
export function useData(): DataConfig {
  const config = use(DataContext)
  if (config === null) {
    throw new E_MISSING_DATA_PROVIDER()
  }
  return config
}
