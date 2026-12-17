import type React from 'react'
import {
  createHashHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type RouterHistory,
} from '@tanstack/react-router'

import { BacklitProvider } from '../../src/main.ts'
import { tanstackRouter } from '../../src/routers/tanstack_router.tsx'
import { RouterProbe } from './router_probe.tsx'

/**
 * Render the router probe with TanStack Router. The loader for `/slow`
 * waits until the test calls `finishSlowRouteLoad()`.
 */
function tanstackApp(history: RouterHistory): {
  App: () => React.ReactElement
  finishSlowRouteLoad: () => void
} {
  const { promise: slowRouteReady, resolve: resolveSlowRoute } = Promise.withResolvers<undefined>()
  const rootRoute = createRootRoute({
    component: () => (
      <BacklitProvider router={tanstackRouter} endpoint="/backlit">
        <RouterProbe />
        <Outlet />
      </BacklitProvider>
    ),
  })
  const pages = ['/', '/invoices', '/customers'].map((path) =>
    createRoute({ getParentRoute: () => rootRoute, path })
  )
  const slowRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/slow',
    loader: () => slowRouteReady,
  })
  const router = createRouter({ routeTree: rootRoute.addChildren([...pages, slowRoute]), history })

  return {
    App: () => <RouterProvider router={router} />,
    finishSlowRouteLoad: () => {
      resolveSlowRoute(undefined)
    },
  }
}

/** The app on TanStack Router, with its location in memory at `path`. */
export function tanstackAppAt(path: string) {
  return tanstackApp(createMemoryHistory({ initialEntries: [path] }))
}

/**
 * The app on TanStack Router, with its location in the hash of the address
 * bar, so that the Back and the Forward buttons of the browser and the
 * warning of the browser work. `tests/fixtures/tanstack_app.html` renders it.
 */
export function tanstackAppInBrowser() {
  return tanstackApp(createHashHistory())
}

/** The path of the page that renders `tanstackAppInBrowser`, at the location `/`. */
export const TANSTACK_APP_PAGE = '/tests/fixtures/tanstack_app.html#/'
