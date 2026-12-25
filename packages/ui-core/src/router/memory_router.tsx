/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import type { RouterAdapterContract } from '../types.ts'

/**
 * The base of the URL that parses the path in memory. Only its path and its
 * query string are read.
 */
const MEMORY_ORIGIN = 'http://memory.invalid'

/**
 * Track the current path and any destination blocked by unsaved changes.
 */
class MemoryHistory {
  #path: string
  /** The path of the navigation waiting for `proceed` or `cancel`. */
  #blockedPath: string | null = null
  #blockerCount = 0
  #listeners = new Set<() => void>()

  constructor(path: string) {
    this.#path = path
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  path = (): string => this.#path

  isNavigationBlocked = (): boolean => this.#blockedPath !== null

  /** Navigate to `path` unless a blocker requires confirmation for a pathname change. */
  navigate(path: string): void {
    const currentPathname = new URL(this.#path, MEMORY_ORIGIN).pathname
    const nextPathname = new URL(path, MEMORY_ORIGIN).pathname
    const shouldBlockNavigation = this.#blockerCount > 0 && currentPathname !== nextPathname
    if (shouldBlockNavigation) {
      this.#blockedPath = path
    } else {
      this.#path = path
    }
    this.#notify()
  }

  /** Register a blocker and return a function that removes it. */
  addBlocker(): () => void {
    this.#blockerCount += 1
    return () => {
      this.#blockerCount -= 1
      if (this.#blockerCount === 0) {
        this.cancel()
      }
    }
  }

  /** Resume the blocked navigation. */
  proceed = (): void => {
    if (this.#blockedPath === null) {
      return
    }
    this.#path = this.#blockedPath
    this.#blockedPath = null
    this.#notify()
  }

  /** Cancel the blocked navigation and keep the current path. */
  cancel = (): void => {
    this.#blockedPath = null
    this.#notify()
  }

  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }
}

/**
 * Create a router for tests, Storybook and docs previews. Start at `path`,
 * for example `/invoices?page=2`. A blocker can intercept both links and
 * programmatic navigation.
 *
 * The router stores only the current path, so push and replace behave alike.
 * It never loads a page or requests a browser warning.
 */
export function createMemoryRouter(path: string): RouterAdapterContract {
  const history = new MemoryHistory(path)

  return {
    Link({ to, children, ...rest }) {
      return (
        // oxlint-disable-next-line backlit/no-markup -- the memory router lives in `ui-core` with no dependency, so that each package and app can use it, and its `Link` must render a link. It is the only HTML element of `ui-core`.
        <a
          href={to}
          {...rest}
          onClick={(event) => {
            event.preventDefault()
            history.navigate(to)
          }}
        >
          {children}
        </a>
      )
    },
    useLocation() {
      const current = useSyncExternalStore(history.subscribe, history.path, history.path)
      return useMemo(() => {
        const url = new URL(current, MEMORY_ORIGIN)
        return { pathname: url.pathname, search: url.search }
      }, [current])
    },
    useNavigate() {
      return useCallback((to: string) => {
        history.navigate(to)
      }, [])
    },
    // beacon-allow ui-component-design: the rule gives the `use` prefix only to a function that calls a hook, but the `RouterAdapterContract` interface names this member `useIsNavigating`, and each adapter must give it.
    // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- the adapter names this member `useIsNavigating`, and a router in memory has no page to load.
    useIsNavigating() {
      return false
    },
    useNavigationBlocker(shouldBlock) {
      useEffect(() => {
        if (!shouldBlock) {
          return
        }
        return history.addBlocker()
      }, [shouldBlock])
      const isNavigationBlocked = useSyncExternalStore(
        history.subscribe,
        history.isNavigationBlocked,
        history.isNavigationBlocked
      )
      return {
        isBlocked: shouldBlock && isNavigationBlocked,
        proceed: history.proceed,
        cancel: history.cancel,
      }
    },
  }
}
