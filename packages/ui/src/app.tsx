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
import type {
  LinkComponent,
  NavigateFunction,
  BacklitClientConfig,
  BacklitContextValue,
} from './types.ts'

/**
 * Sets up everything a Backlit frontend needs to run and wraps the application
 * in it: the request cache, the client built from `baseUrl`, the extensions
 * installed, and the components used to render fields, nodes and icons.
 *
 * The application is passed as children and renders inside this, which is where
 * its router goes. Nothing here knows about routing.
 */
export function BacklitApp({
  baseUrl,
  link,
  navigate,
  extensions,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> &
  BacklitClientConfig & {
    link: LinkComponent
    navigate: NavigateFunction
    children: React.ReactNode
  }): React.ReactElement {
  const [queryClient] = useState(() => new QueryClient())
  const [client] = useState(() => createClient({ baseUrl }))

  return (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={link}
        navigate={navigate}
        {...(extensions && { extensions })}
        {...(primitives && { primitives })}
        {...(blocks && { blocks })}
        {...(icons && { icons })}
      >
        {children}
      </BacklitProvider>
    </QueryClientProvider>
  )
}
