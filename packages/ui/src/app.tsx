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
import { ThemeProvider } from '@backlit/shadcn-design-system'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { createClient } from './client.ts'
import { BacklitProvider } from './provider.tsx'
import type {
  LinkComponent,
  NavigateFunction,
  BacklitClientConfig,
  BacklitContextValue,
  SearchParamsAdapter,
} from './types.ts'

/**
 * Sets up everything the web renderer needs to run and wraps the host's app
 * in it: the colour mode, the request cache, the client built from `baseUrl`,
 * the extensions installed, and the components used to render fields, nodes
 * and icons.
 *
 * The application is passed as children and renders inside this, which is where
 * its router goes. Nothing here knows about routing.
 */
export function BacklitApp({
  baseUrl,
  locale,
  timeZone,
  link,
  navigate,
  searchParams,
  extensions,
  primitives,
  blocks,
  icons,
  children,
}: Partial<BacklitContextValue> &
  BacklitClientConfig & {
    link: LinkComponent
    navigate: NavigateFunction
    searchParams: SearchParamsAdapter
    children: React.ReactNode
  }): React.ReactElement {
  const [queryClient] = useState(() => new QueryClient())
  const [client] = useState(() => createClient({ baseUrl }))

  // The shell owns the colour mode control, so it owns the provider ([[0185]]).
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          locale={locale}
          timeZone={timeZone}
          link={link}
          navigate={navigate}
          searchParams={searchParams}
          {...(extensions && { extensions })}
          {...(primitives && { primitives })}
          {...(blocks && { blocks })}
          {...(icons && { icons })}
        >
          {children}
        </BacklitProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
