/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { createClient } from './client.ts'
import { BacklitProvider } from './provider.tsx'
import type { BacklitClientConfig, BacklitContextValue } from './types.ts'

/**
 * The environment a Backlit frontend runs on: the Query client, the transport and
 * the primitive and block registries — what a consumer never tunes. It builds the
 * client from `baseUrl`, sets up the cache, and provides the one Backlit context
 * around the host's app as children. The router and shell are the host's, mounted
 * inside this ([[0044]]); it knows nothing of routing.
 */
export function BacklitApp({
  baseUrl,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> &
  BacklitClientConfig & { children: React.ReactNode }): React.ReactElement {
  const [queryClient] = useState(() => new QueryClient())
  const [client] = useState(() => createClient({ baseUrl }))

  return (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        {...(primitives && { primitives })}
        {...(blocks && { blocks })}
        {...(icons && { icons })}
      >
        {children}
      </BacklitProvider>
    </QueryClientProvider>
  )
}
