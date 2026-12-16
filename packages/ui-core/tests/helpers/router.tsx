import type React from 'react'
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'

import {
  RouterProvider,
  useLeaveWarning,
  useRouter,
  type LinkProps,
  type RouterAdapter,
} from '../../src/main.ts'

/**
 * The history of a router that the app gives, kept in memory. A navigation
 * waits while a blocker is on.
 */
class MemoryHistory {
  path: string
  held: string | null = null
  /** A history in memory has no page to load, so it is never pending. */
  pending = false
  blockers = 0
  #listeners = new Set<() => void>()

  constructor(path: string) {
    this.path = path
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  go(path: string): void {
    if (this.blockers > 0) {
      this.held = path
    } else {
      this.path = path
    }
    this.#notify()
  }

  proceed(): void {
    if (this.held !== null) {
      this.path = this.held
      this.held = null
      this.#notify()
    }
  }

  reset(): void {
    this.held = null
    this.#notify()
  }

  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }
}

/**
 * A router adapter of the app that keeps its location in memory, and a
 * provider that hands it to the tree.
 */
export function routerAt(path: string): {
  Provider: (props: { children: React.ReactNode }) => React.ReactElement
} {
  const history = new MemoryHistory(path)

  const router: RouterAdapter = {
    Link({ to, children, ...rest }: LinkProps) {
      return (
        <a
          href={to}
          {...rest}
          onClick={(event) => {
            event.preventDefault()
            history.go(to)
          }}
        >
          {children}
        </a>
      )
    },
    useLocation() {
      const current = useSyncExternalStore(history.subscribe, () => history.path)
      return useMemo(() => {
        const url = new URL(current, 'http://app.test')
        return { pathname: url.pathname, search: url.searchParams }
      }, [current])
    },
    useNavigate() {
      return useCallback((to: string) => {
        history.go(to)
      }, [])
    },
    usePending() {
      return useSyncExternalStore(history.subscribe, () => history.pending)
    },
    useBlocker(when) {
      useEffect(() => {
        if (!when) {
          return
        }
        history.blockers += 1
        return () => {
          history.blockers -= 1
        }
      }, [when])
      const blocked = useSyncExternalStore(history.subscribe, () => history.held !== null)
      return {
        blocked,
        proceed: () => history.proceed(),
        reset: () => history.reset(),
      }
    },
  }

  function Provider({ children }: { children: React.ReactNode }) {
    return <RouterProvider router={router}>{children}</RouterProvider>
  }

  return { Provider }
}

/**
 * A page of the app. It renders a link and a button from the adapter of
 * `useRouter`, shows the location, and shows a dialog while
 * `useLeaveWarning(unsaved)` holds a navigation.
 */
export function PageProbe({ unsaved }: { unsaved: boolean }): React.ReactElement {
  const { Link, useLocation, useNavigate } = useRouter()
  const location = useLocation()
  const navigate = useNavigate()
  const warning = useLeaveWarning(unsaved)

  return (
    <>
      <Link to="/invoices">Invoices</Link>
      <button type="button" onClick={() => navigate('/customers')}>
        Customers
      </button>
      <output>
        {location.search.size > 0
          ? `${location.pathname}?${location.search.toString()}`
          : location.pathname}
      </output>
      {warning.blocked && (
        <div role="alertdialog" aria-label="Leave this page?">
          <button type="button" onClick={warning.proceed}>
            Leave
          </button>
          <button type="button" onClick={warning.reset}>
            Stay
          </button>
        </div>
      )}
    </>
  )
}
