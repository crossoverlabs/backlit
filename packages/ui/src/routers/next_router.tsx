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
 * Track pending transitions and the navigation blocked by unsaved changes.
 */
class NextNavigations {
  /** One entry for each navigation whose transition is pending. */
  #pending = new Set<symbol>()
  #blockerCount = 0
  /** Run this callback if the user confirms navigation. */
  #blockedNavigation: (() => void) | null = null
  #listeners = new Set<() => void>()

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  isPending = (): boolean => this.#pending.size > 0

  isNavigationBlocked = (): boolean => this.#blockedNavigation !== null

  /** Track a pending transition and return a function that marks it complete. */
  trackTransition(): () => void {
    const navigation = Symbol('navigation')
    this.#pending.add(navigation)
    this.#notify()
    return () => {
      this.#pending.delete(navigation)
      this.#notify()
    }
  }

  /** Navigate immediately unless a blocker requires confirmation. */
  navigate(performNavigation: () => void): void {
    if (this.#blockerCount > 0) {
      this.#blockedNavigation = performNavigation
      this.#notify()
    } else {
      performNavigation()
    }
  }

  /** Register a blocker and return a function that removes it. */
  addBlocker(): () => void {
    this.#blockerCount += 1
    return () => {
      this.#blockerCount -= 1
      if (this.#blockerCount === 0) {
        this.reset()
      }
    }
  }

  /** Resume the blocked navigation. */
  proceed = (): void => {
    const performNavigation = this.#blockedNavigation
    this.reset()
    performNavigation?.()
  }

  /** Cancel the blocked navigation and stay on the current page. */
  reset = (): void => {
    this.#blockedNavigation = null
    this.#notify()
  }

  #notify(): void {
    for (const listener of this.#listeners) {
      listener()
    }
  }
}

const navigations = new NextNavigations()
const INACTIVE_BLOCKER = {
  blocked: false,
  proceed: navigations.proceed,
  reset: navigations.reset,
}
const ACTIVE_BLOCKER = {
  blocked: true,
  proceed: navigations.proceed,
  reset: navigations.reset,
}

/**
 * Return a function that navigates in a React transition. Track the transition
 * until Next.js renders the destination page.
 */
function useNavigationInTransition(): (to: string, options?: { replace?: boolean }) => void {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!isPending) {
      return
    }
    return navigations.trackTransition()
  }, [isPending])

  return useCallback(
    (to: string, options?: { replace?: boolean }) => {
      navigations.navigate(() => {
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
 * Pass this adapter to `BacklitProvider` in a Next.js client component.
 * `usePending` tracks transitions started by the adapter’s `Link` and `navigate`.
 *
 * A blocker intercepts these navigations and requests a browser warning
 * before the user leaves the page. The App Router cannot block the browser’s
 * Back and Forward buttons.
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
      const removeBlocker = navigations.addBlocker()
      const handleBeforeUnload = (event: BeforeUnloadEvent) => {
        event.preventDefault()
      }
      window.addEventListener('beforeunload', handleBeforeUnload)
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload)
        removeBlocker()
      }
    }, [when])
    const isNavigationBlocked = useSyncExternalStore(
      navigations.subscribe,
      navigations.isNavigationBlocked,
      () => false
    )
    return when && isNavigationBlocked ? ACTIVE_BLOCKER : INACTIVE_BLOCKER
  },
}
