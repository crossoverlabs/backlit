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
 * An app on TanStack Router with the pages `/`, `/invoices`, `/customers`
 * and `/slow`. `BacklitProvider` gets the TanStack adapter, and each page
 * shows `RouterProbe`. The loader of `/slow` waits until the server answers
 * with `answerSlowPage`.
 */
function tanstackApp(history: RouterHistory): {
  App: () => React.ReactElement
  answerSlowPage: () => void
} {
  const slowPage = Promise.withResolvers<undefined>()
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
  const slow = createRoute({
    getParentRoute: () => rootRoute,
    path: '/slow',
    loader: () => slowPage.promise,
  })
  const router = createRouter({ routeTree: rootRoute.addChildren([...pages, slow]), history })

  return {
    App: () => <RouterProvider router={router} />,
    answerSlowPage: () => {
      slowPage.resolve(undefined)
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
