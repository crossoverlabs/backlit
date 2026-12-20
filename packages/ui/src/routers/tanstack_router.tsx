/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import {
  Link as TanStackLink,
  useBlocker,
  useLocation,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { useCallback, useEffect, useMemo } from 'react'
import type { NavigationBlocker, RouterAdapterContract } from '@usebacklit/ui-core'

/** No navigation is currently blocked. */
const INACTIVE_BLOCKER: NavigationBlocker = {
  isBlocked: false,
  proceed: () => {},
  cancel: () => {},
}

/**
 * The router adapter of TanStack Router. Give it to `BacklitProvider` inside
 * the `RouterProvider` of TanStack Router.
 *
 * The blocker intercepts links, programmatic navigation and browser history
 * changes. It also requests a browser warning before the user leaves the page.
 */
export const tanstackRouter: RouterAdapterContract = {
  Link({ to, ...rest }) {
    return <TanStackLink to={to} {...rest} />
  },
  useLocation() {
    const location = useLocation()
    return useMemo(
      () => ({ pathname: location.pathname, search: new URLSearchParams(location.searchStr) }),
      [location.pathname, location.searchStr]
    )
  },
  useNavigate() {
    const navigate = useNavigate()
    return useCallback(
      (to: string, options?: { replace?: boolean }) => {
        void navigate({ to, replace: options?.replace === true })
      },
      [navigate]
    )
  },
  useIsNavigating() {
    return useRouterState({ select: (state) => state.status === 'pending' })
  },
  useNavigationBlocker(shouldBlock) {
    const blocker = useBlocker({
      shouldBlockFn: () => shouldBlock,
      enableBeforeUnload: () => shouldBlock,
      disabled: !shouldBlock,
      withResolver: true,
    })

    // TanStack Router leaves a blocked navigation parked after the blocker turns off.
    // Explicitly reset it when `shouldBlock` becomes false so the user stays on the page.
    useEffect(() => {
      if (!shouldBlock && blocker.status === 'blocked') {
        blocker.reset()
      }
    }, [shouldBlock, blocker])

    return useMemo<NavigationBlocker>(
      () =>
        blocker.status === 'blocked'
          ? { isBlocked: true, proceed: blocker.proceed, cancel: blocker.reset }
          : INACTIVE_BLOCKER,
      [blocker]
    )
  },
}
