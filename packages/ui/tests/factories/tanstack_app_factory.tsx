import { onTestFinished } from 'vitest'
import type { ReactNode } from 'react'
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

type TestRoute = { path: string; loader?: () => Promise<void> }

export class TanStackAppFactory {
  #routes: TestRoute[] = []
  #createHistory: () => RouterHistory

  private constructor(createHistory: () => RouterHistory) {
    this.#createHistory = createHistory
  }

  /** Start at the supplied path without changing the browser URL. */
  static withMemoryHistory(initialPath = '/') {
    return new TanStackAppFactory(() => createMemoryHistory({ initialEntries: [initialPath] }))
  }

  /** Use the browser's hash so Back and Forward navigate the test app. */
  static withHashHistory() {
    return new TanStackAppFactory(() => {
      const { href } = window.location
      const originalState: unknown = window.history.state
      const history = createHashHistory()
      onTestFinished(() => {
        history.destroy()
        window.history.replaceState(originalState, '', href)
      })
      return history
    })
  }

  withRoutes(routes: (string | TestRoute)[]) {
    this.#routes = routes.map((route) => (typeof route === 'string' ? { path: route } : route))
    return this
  }

  create(children: ReactNode) {
    const rootRoute = createRootRoute({
      component: () => (
        <BacklitProvider router={tanstackRouter} endpoint="/backlit">
          {children}
          <Outlet />
        </BacklitProvider>
      ),
    })
    const routes = this.#routes.map((route) =>
      createRoute({ getParentRoute: () => rootRoute, ...route })
    )
    const router = createRouter({
      routeTree: rootRoute.addChildren(routes),
      history: this.#createHistory(),
    })

    return { App: () => <RouterProvider router={router} /> }
  }
}
