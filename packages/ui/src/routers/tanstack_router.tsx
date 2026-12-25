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
  useRouter as useTanStackRouter,
  useRouterState,
  type RouterHistory,
} from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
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
 * Reads raw search strings from `router.history.location.search` and navigates
 * through `router.history.push` / `router.history.replace` so repeated keys and
 * literal brackets are never rewritten by TanStack Router’s JSON search
 * serializer.
 *
 * The blocker intercepts pathname changes across links, programmatic navigation
 * and browser history changes while allowing same-page query-string state
 * updates. It also requests a browser warning before the user leaves the page.
 */
export const tanstackRouter: RouterAdapterContract = {
  Link({ to, ...rest }) {
    return <TanStackLink to={to} {...rest} />
  },
  useLocation() {
    const router = useTanStackRouter()
    const history = router.history as RouterHistory
    const subscribe = useCallback(
      (onStoreChange: () => void) => history.subscribe(onStoreChange),
      [history]
    )
    const getSnapshot = useCallback(() => history.location, [history])
    const historyLocation = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    return useMemo(
      () => ({ pathname: historyLocation.pathname, search: historyLocation.search }),
      [historyLocation.pathname, historyLocation.search]
    )
  },
  useNavigate() {
    const router = useTanStackRouter()
    const history = router.history as RouterHistory
    return useCallback(
      // beacon-allow ui/code-style: `replace` and `scroll` match the established `RouterAdapterContract.useNavigate` option names.
      (to: string, options?: { replace?: boolean; scroll?: boolean }) => {
        if (options?.replace === true) {
          history.replace(to)
        } else {
          history.push(to)
        }
      },
      [history]
    )
  },
  useIsNavigating() {
    return useRouterState({ select: (state) => state.status === 'pending' })
  },
  useNavigationBlocker(shouldBlock) {
    const blockerOptions = useMemo(
      () => ({
        shouldBlockFn: ({
          current,
          next,
        }: {
          current: { pathname: string }
          next: { pathname: string }
        }) => {
          const isPathnameChange = current.pathname !== next.pathname
          return shouldBlock && isPathnameChange
        },
        enableBeforeUnload: () => shouldBlock,
        disabled: !shouldBlock,
        withResolver: true as const,
      }),
      [shouldBlock]
    )
    const blocker = useBlocker(blockerOptions)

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
