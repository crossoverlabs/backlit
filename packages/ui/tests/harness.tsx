/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Test-only harness: builds a host-style TanStack router — a root route that
 * renders the given shell, and a `$resource/$view` catch-all backed by
 * BacklitCollectionPage — then mounts it in the app's provider stack against a mock
 * client. It stands in for what a host authors, so the tests exercise the
 * components the way a real app drives them. Not a build entry.
 */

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
import { BacklitCollectionPage } from '../src/pages/collection_page.tsx'
import type { BacklitClientContract, LinkComponent, NavigateFunction } from '../src/types.ts'

/**
 * The application's link. A plain anchor is enough here: the tests navigate by
 * setting the router's initial history entry, never by clicking, and an anchor
 * keeps the harness independent of how the router types its routes. It is also
 * what an application with no router would supply.
 */
export const testLink: LinkComponent = ({ resource, view, rowId, children, className }) => (
  <a className={className} href={`/${resource}/${view}${rowId === undefined ? '' : `/${rowId}`}`}>
    {children}
  </a>
)

/**
 * The application's programmatic navigation. It does nothing by default, since
 * most tests render a block that never redirects; a test that cares passes its
 * own spy instead and asserts on what it was called with.
 */
export const testNavigate: NavigateFunction = () => {}

/** The host-side plumbing 0065 asks for: the route holds the address and passes it down. */
function CollectionRoute() {
  const { resource = '', view = '' } = useParams({ strict: false })
  return <BacklitCollectionPage resource={resource} view={view} />
}

/** A host-style router: `root` is the shell, `$resource/$view` renders the collection page. */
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
    component: CollectionRoute,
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
      <BacklitProvider client={options.client} link={testLink} navigate={testNavigate}>
        <RouterProvider router={router} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}
