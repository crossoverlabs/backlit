/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Storybook-only harness for the app runtime: fixtures, a mock client, and a
 * decorator that stands the app up against them without a network. It plays the
 * host — building a router whose root is the story's shell and whose catch-all is
 * BacklitCollectionPage — then wraps it in BacklitApp's provider stack against a mock
 * transport and a memory history. Not a build entry.
 */

import type { ReactNode } from 'react'
import { useState } from 'react'
import type { Manifest, ViewNode } from '@backlit/contract'
import type { Decorator } from '@storybook/react-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitCollectionPage } from '../src/pages/collection_page.tsx'
import type { BacklitClient } from '../src/types.ts'

export const manifest: Manifest = {
  preferences: { title: 'Backlit Admin' },
  navigation: [
    { label: 'Users', resource: 'users', view: 'list' },
    { label: 'Posts', resource: 'posts', view: 'list' },
    { label: 'Settings', resource: 'settings', view: 'general' },
  ],
}

export const usersListView: ViewNode = {
  kind: 'view',
  id: 'list',
  slots: {
    content: [
      {
        kind: 'table',
        meta: {
          title: 'Users',
          columns: [
            { key: 'name', label: 'Full name', kind: 'text' },
            { key: 'email', label: 'Email', kind: 'text', format: 'email' },
            {
              key: 'role',
              label: 'Role',
              kind: 'enum',
              displayHint: 'badge',
              options: [
                { value: 'admin', label: 'Admin' },
                { value: 'member', label: 'Member' },
              ],
            },
          ],
        },
        data: [
          { name: 'Ada Lovelace', email: 'ada@backlit.dev', role: 'admin' },
          { name: 'Alan Turing', email: 'alan@backlit.dev', role: 'member' },
          { name: 'Grace Hopper', email: 'grace@backlit.dev', role: 'member' },
        ],
      },
    ],
  },
}

const pending = <T,>() => new Promise<T>(() => {})

type MockOptions = {
  manifest?: Manifest | 'pending'
  view?: ViewNode | null | 'pending' | 'error'
}

/**
 * A `BacklitClient` backed by fixtures. Each method can be told to hang
 * (`'pending'`), reject (`'error'`), or resolve a value — enough to drive every
 * loading state from a story.
 */
export function mockClient(options: MockOptions = {}): BacklitClient {
  return {
    getManifest: () =>
      options.manifest === 'pending'
        ? pending<Manifest>()
        : Promise.resolve(options.manifest ?? manifest),
    getView: () => {
      if (options.view === 'pending') return pending<ViewNode | null>()
      if (options.view === 'error') return Promise.reject(new Error('Failed to load view'))
      return Promise.resolve(options.view === undefined ? usersListView : options.view)
    },
  }
}

export type BacklitStoryParams = {
  client?: BacklitClient
  path?: string
}

function BacklitStoryHarness({
  params,
  children,
}: {
  params: BacklitStoryParams | undefined
  children: ReactNode
}) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
  )
  const [client] = useState(() => params?.client ?? mockClient())
  const [router] = useState(() => {
    const rootRoute = createRootRoute({ component: () => <>{children}</> })
    const viewRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '$',
      component: BacklitCollectionPage,
    })
    return createRouter({
      routeTree: rootRoute.addChildren([viewRoute]),
      history: createMemoryHistory({ initialEntries: [params?.path ?? '/users/list'] }),
    })
  })

  return (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider client={client}>
        <RouterProvider router={router} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

/** Wraps a story in the app's provider stack, configured via `parameters.backlit`. */
export const backlitDecorator: Decorator = (Story, context) => (
  <BacklitStoryHarness params={context.parameters.backlit as BacklitStoryParams | undefined}>
    <Story />
  </BacklitStoryHarness>
)
