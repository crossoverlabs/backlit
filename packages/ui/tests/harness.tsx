/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Test-only harness: builds a host-style TanStack router — a root route that
 * renders the given shell, and a `$resource/$view` catch-all backed by
 * BacklitViewPage — then mounts it in the app's provider stack against a mock
 * client. It stands in for what a host authors, so the tests exercise the
 * components the way a real app drives them. Not a build entry.
 */

import { useSyncExternalStore } from 'react'
import type { ReactElement } from 'react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useParams,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import { stringifySearchParams } from '../src/search_params.ts'
import type {
  BacklitClientContract,
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from '../src/types.ts'

/**
 * The host's link. A plain anchor is enough here: the tests navigate by
 * setting the router's initial history entry, never by clicking, and an anchor
 * keeps the harness independent of how the router types its routes. It is also
 * what a host with no router would supply.
 */
export const testLink: LinkComponent = ({ resource, view, args, search, children, className }) => {
  const tail = args === undefined || args.length === 0 ? '' : `/${args.join('/')}`
  const query = search === undefined ? '' : `?${stringifySearchParams(search)}`

  return (
    <a className={className} href={`/${resource}/${view}${tail}${query}`}>
      {children}
    </a>
  )
}

/**
 * The host's programmatic navigation. It does nothing by default, since
 * most tests render a block that never redirects; a test that cares passes its
 * own spy instead and asserts on what it was called with.
 */
export const testNavigate: NavigateFunction = () => {}

/**
 * An adapter over in-memory records, the search-state fake for tests: one
 * for the page and one per open dialog, the way a router host reads the
 * real location for the page and a history state entry for each dialog.
 */
export function testSearchParams(
  initial: SearchParams = {},
  dialogs: SearchParams[] = []
): SearchParamsAdapter & { read(dialog?: number): SearchParams } {
  let page = initial
  const stack = [...dialogs]
  const listeners = new Set<() => void>()
  const readOf = (dialog: number | undefined) =>
    dialog === undefined ? page : (stack[dialog] ?? {})

  return {
    // Not part of the adapter: how a test asserts what was written.
    read: (dialog) => readOf(dialog),
    useRead: (dialog) =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => readOf(dialog)
      ),
    write: (next, dialog) => {
      if (dialog === undefined) {
        page = next
      } else {
        stack[dialog] = next
      }
      for (const listener of listeners) {
        listener()
      }
    },
  }
}

/** The host-side plumbing 0065 asks for: the route holds the address and passes it down. */
function ViewRoute() {
  const { resource = '', view = '' } = useParams({ strict: false })
  return <BacklitViewPage resource={resource} view={view} />
}

/** A host-style router: `root` is the shell, `$resource/$view` renders the page. */
export function createTestRouter(root: () => ReactElement, path = '/') {
  const rootRoute = createRootRoute({ component: root })
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => null,
  })
  const viewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '$resource/$view',
    component: ViewRoute,
  })

  return createRouter({
    routeTree: rootRoute.addChildren([indexRoute, viewRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
}

/** Renders a host router inside the app's provider stack, with a mock client. */
export function renderApp(options: {
  root: () => ReactElement
  path?: string
  client: BacklitClientContract
}) {
  const router = createTestRouter(options.root, options.path)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={options.client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <RouterProvider router={router} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}
