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
import { ViewPath } from './view_path.ts'
import { ZoneCache } from './zone_cache.ts'

/** Configuration and caches shared by data hooks. */
type DataConfig = {
  endpoint: string
  fetch: typeof globalThis.fetch
  slowAfterMilliseconds: number
  /** The paths of the views in the app, under `basePath`. */
  viewPaths: ViewPath
  client: QueryClient
  zones: ZoneCache
}

const DataContext = createContext<DataConfig | null>(null)

/** Mount the provider’s TanStack Query client while mounted and unmount on cleanup. */
function useMountedQueryClient(client: QueryClient): void {
  useEffect(() => {
    client.mount()
    return () => {
      client.unmount()
    }
  }, [client])
}

/**
 * Gives the hooks below it the server of Backlit: `useManifest`, `useView`,
 * `useZone`, `useZoneRequestStatus`, `useViewAddress`, `useRefresh`,
 * `useNavigation` and `useIsBacklitBusy`. It holds one query client of TanStack
 * Query, and the app does not see it. A view, a zone or the manifest loads
 * again only when its hook asks: not when the window gets focus or goes back
 * online, and a failed request is not tried again.
 */
export function DataProvider({
  endpoint,
  fetch,
  slowAfterMilliseconds = 3000,
  basePath = '',
  children,
}: DataProviderProps): React.ReactElement {
  const [cache] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
      },
    })
    return { client, zones: new ZoneCache(client) }
  })
  useMountedQueryClient(cache.client)
  const config = useMemo(
    () => ({
      endpoint: endpoint.replace(/\/+$/, ''),
      fetch,
      slowAfterMilliseconds,
      viewPaths: new ViewPath(basePath),
      ...cache,
    }),
    [endpoint, fetch, slowAfterMilliseconds, basePath, cache]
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
