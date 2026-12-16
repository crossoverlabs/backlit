/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

'use client'

import NextLink from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useSyncExternalStore, useTransition } from 'react'
import type { RouterAdapterContract } from '@usebacklit/ui-core'

/**
 * The navigations of the adapter: the ones whose transition is pending, and
 * the one that waits while a blocker is on. React reads it as an external
 * store.
 */
class NextNavigations {
  /** One entry for each navigation whose transition is pending. */
  #pending = new Set<symbol>()
  #blockers = 0
  /** The navigation that waits for `proceed` or `reset`. */
  #held: (() => void) | null = null
  #listeners = new Set<() => void>()

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  isPending = (): boolean => this.#pending.size > 0

  isHeld = (): boolean => this.#held !== null

  /** Reports a pending transition. The function that it gives reports its end. */
  start(): () => void {
    const navigation = Symbol('navigation')
    this.#pending.add(navigation)
    this.#notify()
    return () => {
      this.#pending.delete(navigation)
      this.#notify()
    }
  }

  /** Runs the navigation `go`, or holds it while a blocker is on. */
  go(go: () => void): void {
    if (this.#blockers > 0) {
      this.#held = go
      this.#notify()
    } else {
      go()
    }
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
    const go = this.#held
    this.reset()
    go?.()
  }

  /** Drops the held navigation, and stays on the page. */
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

const navigations = new NextNavigations()

/**
 * Gives a function that goes to a path in a React transition. The transition
 * stays pending until Next.js renders the next page, and it reports to
 * `navigations` while it is pending.
 */
function useNavigationInTransition(): (to: string, options?: { replace?: boolean }) => void {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!isPending) {
      return
    }
    return navigations.start()
  }, [isPending])

  return useCallback(
    (to: string, options?: { replace?: boolean }) => {
      navigations.go(() => {
        startTransition(() => {
          if (options?.replace === true) {
            router.replace(to)
          } else {
            router.push(to)
          }
        })
      })
    },
    [router]
  )
}

/**
 * The router adapter of the Next.js App Router. Give it to `BacklitProvider`
 * in a client component.
 *
 * Next.js gives no pending state for the whole app. The adapter runs each
 * navigation of its `Link` and of `navigate` in a React transition, so
 * `usePending` is true until Next.js renders the next page, also for a server
 * component that waits.
 *
 * The App Router has no blocker. While a blocker is on, the adapter holds the
 * navigations of its own `Link` and `navigate`, and the browser warns before a
 * reload, a close, or a page outside the app. The Back and the Forward buttons
 * of the browser do not wait: the App Router gives no way to hold them.
 */
export const nextRouter: RouterAdapterContract = {
  Link({ to, ...rest }) {
    const navigate = useNavigationInTransition()
    return (
      <NextLink
        href={to}
        {...rest}
        onNavigate={(event) => {
          event.preventDefault()
          navigate(to)
        }}
      />
    )
  },
  useLocation() {
    const pathname = usePathname()
    const params = useSearchParams()
    return useMemo(
      () => ({ pathname, search: new URLSearchParams(params.toString()) }),
      [pathname, params]
    )
  },
  useNavigate: useNavigationInTransition,
  usePending() {
    return useSyncExternalStore(navigations.subscribe, navigations.isPending, () => false)
  },
  useBlocker(when) {
    useEffect(() => {
      if (!when) {
        return
      }
      const turnOff = navigations.block()
      const warn = (event: BeforeUnloadEvent) => {
        event.preventDefault()
      }
      window.addEventListener('beforeunload', warn)
      return () => {
        window.removeEventListener('beforeunload', warn)
        turnOff()
      }
    }, [when])
    const blocked = useSyncExternalStore(navigations.subscribe, navigations.isHeld, () => false)
    return { blocked, proceed: navigations.proceed, reset: navigations.reset }
  },
}
