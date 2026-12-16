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
import type { RouterAdapterContract } from '@usebacklit/ui-core'

/** A blocker that holds nothing. */
const NOTHING_HELD = { blocked: false, proceed: () => {}, reset: () => {} }

/**
 * The router adapter of TanStack Router. Give it to `BacklitProvider` inside
 * the `RouterProvider` of TanStack Router.
 *
 * While a blocker is on, TanStack Router holds a link, `navigate`, and the
 * Back and the Forward buttons of the browser, and the browser warns before
 * a reload, a close, or a page outside the app.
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
    /**
     * TanStack Router keeps a held navigation when its blocker turns off. The
     * hold lasts only while `when` is true: when the changes are saved while a
     * navigation waits, the cleanup drops it with `reset`, and the person
     * stays.
     */
    const dropHeld = blocker.status === 'blocked' ? blocker.reset : undefined
    useEffect(() => {
      if (!when || dropHeld === undefined) {
        return
      }
      return dropHeld
    }, [when, dropHeld])
    return blocker.status === 'blocked'
      ? { blocked: true, proceed: blocker.proceed, reset: blocker.reset }
      : NOTHING_HELD
  },
}
