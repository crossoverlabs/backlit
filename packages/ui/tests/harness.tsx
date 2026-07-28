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
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitCollectionPage } from '../src/pages/collection_page.tsx'
import type { BacklitClientContract } from '../src/types.ts'

/** A host-style router: `root` is the shell, the catch-all renders BacklitCollectionPage. */
export function createTestRouter(root: () => ReactElement, path = '/') {
  const rootRoute = createRootRoute({ component: root })
  const viewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '$',
    component: BacklitCollectionPage,
  })

  return createRouter({
    routeTree: rootRoute.addChildren([viewRoute]),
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
      <BacklitProvider client={options.client}>
        <RouterProvider router={router} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}
