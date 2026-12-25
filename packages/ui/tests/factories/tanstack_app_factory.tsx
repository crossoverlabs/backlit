import { onTestFinished } from 'vitest'
import type { ReactNode } from 'react'
import {
  createBrowserHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type HistoryLocation,
  type RouterHistory,
} from '@tanstack/react-router'

import { BacklitProvider, type BlockRegistry } from '../../src/main.ts'
import { tanstackRouter } from '../../src/routers/tanstack_router.tsx'

type TestRoute = { path: string; loader?: () => Promise<void> }

export class TanStackAppFactory {
  #routes: TestRoute[] = []
  #blocks: BlockRegistry | undefined
  #createHistory: () => RouterHistory

  private constructor(createHistory: () => RouterHistory) {
    this.#createHistory = createHistory
  }

  /** Start at the supplied path without changing the browser URL. */
  static withMemoryHistory(initialPath = '/') {
    return new TanStackAppFactory(() => createMemoryHistory({ initialEntries: [initialPath] }))
  }

  /** Use the browser's hash so Back and Forward navigate the test app without leaking Vitest's iframe query string. */
  static withHashHistory(initialPath?: string) {
    return new TanStackAppFactory(() => {
      const { href } = window.location
      const originalState: unknown = window.history.state
      if (initialPath !== undefined) {
        window.history.replaceState(
          originalState,
          '',
          `${window.location.pathname}${window.location.search}#${initialPath}`
        )
      }
      const history = createBrowserHistory({
        parseLocation: () => {
          const hashHref = window.location.hash.slice(1) || '/'
          const hashIndex = hashHref.indexOf('#')
          const pathAndSearch = hashIndex === -1 ? hashHref : hashHref.slice(0, hashIndex)
          const searchIndex = pathAndSearch.indexOf('?')
          return {
            href: hashHref,
            pathname: searchIndex === -1 ? pathAndSearch : pathAndSearch.slice(0, searchIndex),
            search: searchIndex === -1 ? '' : pathAndSearch.slice(searchIndex),
            hash: hashIndex === -1 ? '' : hashHref.slice(hashIndex),
            state: window.history.state as HistoryLocation['state'],
          }
        },
        createHref: (nextHref) =>
          `${window.location.pathname}${window.location.search}#${nextHref}`,
      })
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

  withBlocks(blocks: BlockRegistry) {
    this.#blocks = blocks
    return this
  }

  create(children: ReactNode) {
    const blocks = this.#blocks
    const rootRoute = createRootRoute({
      component: () => (
        <BacklitProvider
          router={tanstackRouter}
          endpoint="/backlit"
          {...(blocks === undefined ? {} : { blocks })}
        >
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
