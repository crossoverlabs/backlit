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
 * The location of a memory router, and the navigation that waits while a
 * blocker is on. React reads it as an external store.
 */
class MemoryHistory {
  #path: string
  /** The path of the navigation that waits for `proceed` or `reset`. */
  #held: string | null = null
  #blockers = 0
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

  isHeld = (): boolean => this.#held !== null

  /** Goes to `path`, or holds the navigation while a blocker is on. */
  go(path: string): void {
    if (this.#blockers > 0) {
      this.#held = path
    } else {
      this.#path = path
    }
    this.#notify()
  }

  /** Turns on a blocker. The function that it gives turns it off. */
  block(): () => void {
    this.#blockers += 1
    return () => {
      this.#blockers -= 1
      if (this.#blockers === 0) {
        this.reset()
      }
    }
  }

  /** Lets the held navigation go. */
  proceed = (): void => {
    if (this.#held === null) {
      return
    }
    this.#path = this.#held
    this.#held = null
    this.#notify()
  }

  /** Drops the held navigation, and stays on the path. */
  reset = (): void => {
    this.#held = null
    this.#notify()
  }

  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }
}

/**
 * Makes a router adapter that keeps the location in memory, from the path
 * `path`, such as `/invoices?page=2`. It needs no browser and no router
 * library, so Storybook, the docs previews and the tests give it to
 * `BacklitProvider` of `ui`, or to `RouterProvider`.
 *
 * While a blocker is on, a link and `navigate` wait. It keeps only the current
 * path, so `replace` and a push do the same. It has no page to load, so it is
 * never pending. It has no page of the browser, so nothing warns before a
 * reload or a close.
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
            history.go(to)
          }}
        >
          {children}
        </a>
      )
    },
    useLocation() {
      const current = useSyncExternalStore(history.subscribe, history.path)
      return useMemo(() => {
        const url = new URL(current, MEMORY_ORIGIN)
        return { pathname: url.pathname, search: url.searchParams }
      }, [current])
    },
    useNavigate() {
      return useCallback((to: string) => {
        history.go(to)
      }, [])
    },
    // beacon-allow ui-component-design: the rule gives the `use` prefix only to a function that calls a hook, but the `RouterAdapterContract` interface names this member `usePending`, and each adapter must give it.
    // oxlint-disable-next-line @eslint-react/no-unnecessary-use-prefix -- the adapter names this member `usePending`, and a router in memory has no page to load.
    usePending() {
      return false
    },
    useBlocker(when) {
      useEffect(() => {
        if (!when) {
          return
        }
        return history.block()
      }, [when])
      const blocked = useSyncExternalStore(history.subscribe, history.isHeld)
      return { blocked, proceed: history.proceed, reset: history.reset }
    },
  }
}
