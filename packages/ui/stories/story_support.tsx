/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Storybook-only harness: fixtures, a mock client, and the two decorators a
 * story picks between. `backlitDecorator` plays the host for app-runtime stories
 * — a router whose root is the story's shell and whose catch-all is
 * BacklitCollectionPage, wrapped in BacklitApp's provider stack against a mock
 * transport and a memory history. `withBacklit` is the smaller one for block
 * stories, which render a node directly and need only the context. Not a build
 * entry.
 */

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useParams,
} from '@tanstack/react-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Decorator } from '@storybook/react-vite'
import type { Manifest, TableNode, ViewNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitCollectionPage } from '../src/pages/collection_page.tsx'
import type {
  LinkComponent,
  NavigateFunction,
  BacklitClientContract,
  FieldPrimitiveRegistry,
} from '../src/types.ts'

/** The application's link. An anchor is enough: a story never navigates. */
export const storyLink: LinkComponent = ({ resource, view, children, className }) => (
  <a className={className} href={`/${resource}/${view}`}>
    {children}
  </a>
)

/**
 * Stands in for an application's programmatic navigation. A story has nowhere
 * to go, so this records nothing and does nothing.
 */
export const storyNavigate: NavigateFunction = () => {}

/** Stands in for an application's route: it reads the address and passes it down. */
function CollectionRoute() {
  const { resource = '', view = '' } = useParams({ strict: false })
  return <BacklitCollectionPage resource={resource} view={view} />
}

/*
 * A block renders from its node, so it never calls the client — but every
 * consumer reads the one full context, so a story assembles a proper one. This
 * stub stands in for the transport a block does not touch.
 */
export const stubClient: BacklitClientContract = {
  getManifest: () => Promise.reject(new Error('no backend in this story')),
  getView: () => Promise.reject(new Error('no backend in this story')),
  getZone: () => Promise.reject(new Error('no backend in this story')),
  runAction: () => Promise.reject(new Error('no backend in this story')),
}

/** Wraps a block story in a Backlit context, with optional primitive overrides. */
export function withBacklit(primitives?: FieldPrimitiveRegistry): Decorator {
  return (Story) => (
    // The cache is here because a block may read it as it renders — a form
    // holds the refresh half of an action's outcome ([[0092]]) — even though a
    // story never fetches through it.
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BacklitProvider
        client={stubClient}
        link={storyLink}
        navigate={storyNavigate}
        {...(primitives && { primitives })}
      >
        <Story />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

export const manifest: Manifest = {
  preferences: { title: 'Backlit Admin' },
  areas: {
    main: {
      resources: ['users', 'posts', 'settings'],
      navigation: [
        { label: 'Users', resource: 'users', view: 'list' },
        { label: 'Posts', resource: 'posts', view: 'list' },
        { label: 'Settings', resource: 'settings', view: 'general' },
      ],
    },
  },
  extensions: [],
}

const usersTable: TableNode = {
  kind: 'table',
  meta: {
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
}

export const usersListView: ViewNode = {
  kind: 'view',
  id: 'list',
  slots: { content: [usersTable] },
}

/**
 * A view whose content is two sections — the shape a page takes once it displays
 * more than one thing. The view's own header sits above them, and each
 * section names its own band.
 */
export const sectionedView: ViewNode = {
  kind: 'view',
  id: 'overview',
  title: 'Users',
  description: 'Everyone with access to this workspace.',
  slots: {
    content: [
      {
        kind: 'section',
        title: 'Active',
        description: 'Signed in within the last 30 days.',
        slots: { content: [usersTable] },
      },
      {
        kind: 'section',
        title: 'Invited',
        slots: { content: [{ ...usersTable, data: [usersTable.data[1]!] }] },
      },
    ],
  },
}

/**
 * A dashboard: one section holding a group of stats and a table. This is the
 * composition a widget group exists for — the group says the figures are one
 * set, the section names the band, and the table follows in document order.
 */
export const dashboardView: ViewNode = {
  kind: 'view',
  id: 'overview',
  title: 'Overview',
  description: 'How the store performed over the last 30 days.',
  slots: {
    content: [
      {
        kind: 'section',
        title: 'Revenue',
        description: 'Rolling 30-day totals across every channel.',
        slots: {
          content: [
            {
              kind: 'widget-group',
              slots: {
                content: [
                  {
                    kind: 'stat',
                    title: 'Total revenue',
                    value: '$48,120',
                    icon: 'revenue',
                    tone: 'success',
                    description: { text: '12% up on last month', icon: 'trending-up' },
                    points: {
                      values: [12, 18, 15, 22, 19, 26, 24, 31, 28, 35],
                      label: 'Last 30 days',
                    },
                  },
                  {
                    kind: 'stat',
                    title: 'Orders',
                    value: '1,204',
                    icon: 'orders',
                    tone: 'success',
                    description: { text: '4% up on last month', icon: 'trending-up' },
                  },
                  {
                    kind: 'stat',
                    title: 'Conversion',
                    value: '3.2%',
                    icon: 'conversion',
                    tone: 'danger',
                    description: { text: '0.4pt down on last month', icon: 'trending-down' },
                  },
                ],
              },
            },
            usersTable,
          ],
        },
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
 * A `BacklitClientContract` backed by fixtures. Each method can be told to hang
 * (`'pending'`), reject (`'error'`), or resolve a value — enough to drive every
 * loading state from a story.
 */
export function mockClient(options: MockOptions = {}): BacklitClientContract {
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
    // No story drives a partial refresh yet; the whole-view payload is what
    // seeds a zone, so this is only here to satisfy the transport's shape.
    getZone: () => Promise.resolve(null),
    runAction: () => Promise.resolve({ ok: true }),
  }
}

export type BacklitStoryParams = {
  client?: BacklitClientContract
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
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/',
      component: () => null,
    })
    const viewRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '$resource/$view',
      component: CollectionRoute,
    })
    return createRouter({
      routeTree: rootRoute.addChildren([indexRoute, viewRoute]),
      history: createMemoryHistory({ initialEntries: [params?.path ?? '/users/list'] }),
    })
  })

  return (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider client={client} link={storyLink} navigate={storyNavigate}>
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
