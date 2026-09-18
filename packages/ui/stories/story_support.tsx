/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Storybook-only harness: fixtures, a mock client, and the two decorators a
 * story picks between. `backlitDecorator` plays the host for app-runtime stories
 * — a router whose root is the story's shell and whose catch-all is
 * BacklitViewPage, wrapped in BacklitApp's provider stack against a mock
 * client and a memory history. `withBacklit` is the smaller one for block
 * stories, which render a node directly and need only the context. Not a build
 * entry.
 */

import { useSyncExternalStore } from 'react'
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
import type {
  Manifest,
  SparkAreaChart,
  SuccessResponse,
  TableNode,
  ViewNode,
} from '@backlit/contract'
import { ThemeProvider } from '@backlit/shadcn-design-system'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import type {
  LinkComponent,
  NavigateFunction,
  BacklitClientContract,
  FieldPrimitiveRegistry,
  SearchParams,
  SearchParamsAdapter,
} from '../src/types.ts'
import { omitKeys } from '../src/utils.ts'

/** Makes a spark area chart node with one series from a list of values. */
export function sparkAreaOf(values: number[], label: string): SparkAreaChart {
  return {
    kind: 'spark-area',
    fields: {
      x: { kind: 'number', name: 'point', label: '' },
      series: [{ kind: 'number', name: 'value', label }],
    },
    options: { autoMinValue: true },
    data: values.map((value, point) => ({ point, value })),
  }
}

/**
 * The application's link. An anchor is enough: a story never navigates. It
 * still puts everything the control attached on the anchor ([[0179]]), so a
 * story shows the control as a host would draw it.
 */
export const storyLink: LinkComponent = ({ children, ...address }) => (
  <a
    {...omitKeys(address, 'resource', 'view', 'args', 'mode', 'search')}
    href={`/${address.resource}/${address.view}`}
  >
    {children}
  </a>
)

/**
 * Stands in for an application's programmatic navigation. A story has nowhere
 * to go, so this records nothing and does nothing.
 */
export const storyNavigate: NavigateFunction = () => {}

/** An adapter over one in-memory record, the search-state fake for stories. */
export function storySearchParams(): SearchParamsAdapter {
  let current: SearchParams = {}
  const listeners = new Set<() => void>()

  return {
    useRead: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => current
      ),
    write: (next) => {
      current = next
      for (const listener of listeners) {
        listener()
      }
    },
  }
}

/** Stands in for an application's route: it reads the address and passes it down. */
function CollectionRoute() {
  // A loose read matches every route, so the router cannot say what comes
  // back. The projection names the two params this route declares.
  const { resource, view } = useParams({
    strict: false,
    select: (params: { resource?: string; view?: string }) => ({
      resource: params.resource ?? '',
      view: params.view ?? '',
    }),
  })

  return <BacklitViewPage resource={resource} view={view} />
}

/*
 * A block renders from its node, so it never calls the client — but every
 * consumer reads the one full context, so a story assembles a proper one. This
 * stub stands in for the client a block does not touch.
 */
export const stubClient: BacklitClientContract = {
  getManifest: () => Promise.reject(new Error('no backend in this story')),
  getView: () => Promise.reject(new Error('no backend in this story')),
  getZone: () => Promise.reject(new Error('no backend in this story')),
  runAction: () => Promise.reject(new Error('no backend in this story')),
  getLookup: () => Promise.reject(new Error('no backend in this story')),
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
        searchParams={storySearchParams()}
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
      label: 'Main',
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

/** The one row the invited section shows, named so both fixtures read the same record. */
const invitedUser = { name: 'Alan Turing', email: 'alan@backlit.dev', role: 'member' }

const usersTable: TableNode = {
  kind: 'table',
  fields: [
    { name: 'name', label: 'Full name', kind: 'text' },
    { name: 'email', label: 'Email', kind: 'text', format: 'email' },
    {
      name: 'role',
      label: 'Role',
      kind: 'enum',
      displayVariant: 'badge',
      options: [
        { value: 'admin', label: 'Admin' },
        { value: 'member', label: 'Member' },
      ],
    },
  ],
  data: [
    { name: 'Ada Lovelace', email: 'ada@backlit.dev', role: 'admin' },
    invitedUser,
    { name: 'Grace Hopper', email: 'grace@backlit.dev', role: 'member' },
  ],
}

export const usersListView: ViewNode = {
  kind: 'view',
  resource: 'users',
  name: 'list',
  slots: { content: [usersTable] },
}

/**
 * A view whose content is two sections — the shape a page takes once it displays
 * more than one thing. The view's own header sits above them, and each
 * section names its own band.
 */
export const sectionedView: ViewNode = {
  kind: 'view',
  resource: 'users',
  name: 'overview',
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
        slots: { content: [{ ...usersTable, data: [invitedUser] }] },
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
  resource: 'users',
  name: 'overview',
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
                    kind: 'widget',
                    title: 'Total revenue',
                    titleIcon: 'revenue',
                    stat: {
                      value: 48120,
                      field: {
                        kind: 'number',
                        name: 'revenue',
                        label: '',
                        format: 'currency',
                        currency: 'USD',
                      },
                      prior: 42964,
                      delta: 'percent',
                      tone: 'success',
                    },
                    caption: 'Last 30 days',
                    chart: sparkAreaOf([12, 18, 15, 22, 19, 26, 24, 31, 28, 35], 'Revenue'),
                  },
                  {
                    kind: 'widget',
                    title: 'Orders',
                    titleIcon: 'orders',
                    stat: {
                      value: 1204,
                      field: { kind: 'number', name: 'orders', label: '', format: 'integer' },
                      prior: 1158,
                      delta: 'percent',
                      tone: 'success',
                    },
                  },
                  {
                    kind: 'widget',
                    title: 'Conversion',
                    titleIcon: 'conversion',
                    stat: {
                      value: 0.032,
                      field: {
                        kind: 'number',
                        name: 'conversion',
                        label: '',
                        format: 'percent',
                        decimals: 1,
                      },
                      prior: 0.036,
                      delta: 'absolute',
                      tone: 'danger',
                    },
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
      if (options.view === 'pending') {
        return pending<SuccessResponse & { node: ViewNode }>()
      }
      if (options.view === 'error') return Promise.reject(new Error('Failed to load view'))
      const node = options.view === undefined ? usersListView : options.view
      return Promise.resolve(
        node === null
          ? { kind: 'error' as const, status: 404 as const, code: 'E_VIEW_NOT_FOUND' }
          : { kind: 'success' as const, status: 200 as const, node }
      )
    },
    // No story drives a partial refresh yet; the whole-view payload is what
    // seeds a zone, so this is only here to satisfy the client's shape.
    getZone: () =>
      Promise.resolve({ kind: 'error' as const, status: 404 as const, code: 'E_ZONE_NOT_FOUND' }),
    runAction: () => Promise.resolve({ kind: 'success', status: 200 }),
    // No story drives a picker yet either; same reason as getZone above.
    getLookup: () =>
      Promise.resolve({ kind: 'error' as const, status: 404 as const, code: 'E_LOOKUP_NOT_FOUND' }),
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

  // The same provider stack as `BacklitApp`. The brand menu reads the colour
  // mode from the theme provider ([[0185]]).
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BacklitProvider
          client={client}
          link={storyLink}
          navigate={storyNavigate}
          searchParams={storySearchParams()}
        >
          <RouterProvider router={router} />
        </BacklitProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}

/** Wraps a story in the app's provider stack, configured via `parameters.backlit`. */
export const backlitDecorator: Decorator = (Story, context) => (
  <BacklitStoryHarness params={context.parameters.backlit as BacklitStoryParams | undefined}>
    <Story />
  </BacklitStoryHarness>
)
