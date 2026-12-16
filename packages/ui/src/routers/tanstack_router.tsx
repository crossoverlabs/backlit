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
import type { RouterAdapter } from '@usebacklit/ui-core'

/** A blocker that holds nothing. */
const NOTHING_HELD = { blocked: false, proceed: () => {}, reset: () => {} }

/**
 * Keeps a navigation that TanStack Router holds only while `when` is true.
 * TanStack Router keeps a held navigation when its blocker turns off, so when
 * the changes are saved while a navigation waits, this drops it with `reset`
 * of the held navigation, and the person stays.
 */
function useHoldOnlyWhile(when: boolean, reset: (() => void) | undefined): void {
  useEffect(() => {
    if (!when || reset === undefined) {
      return
    }
    return reset
  }, [when, reset])
}

/**
 * The router adapter of TanStack Router. Give it to `BacklitProvider` inside
 * the `RouterProvider` of TanStack Router.
 *
 * While a blocker is on, TanStack Router holds a link, `navigate`, and the
 * Back and the Forward buttons of the browser, and the browser warns before
 * a reload, a close, or a page outside the app.
 */
export const tanstackRouter: RouterAdapter = {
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
  usePending() {
    return useRouterState({ select: (state) => state.status === 'pending' })
  },
  useBlocker(when) {
    const blocker = useBlocker({
      shouldBlockFn: () => when,
      enableBeforeUnload: () => when,
      disabled: !when,
      withResolver: true,
    })
    useHoldOnlyWhile(when, blocker.status === 'blocked' ? blocker.reset : undefined)
    return blocker.status === 'blocked'
      ? { blocked: true, proceed: blocker.proceed, reset: blocker.reset }
      : NOTHING_HELD
  },
}
