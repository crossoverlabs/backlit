/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { createContext, use } from 'react'

import type { Blocker, RouterAdapterContract } from '../types.ts'

/**
 * Backlit cannot work with no router, so the app always gives one, and no
 * hook checks for a missing router. The context has no default adapter.
 */
const RouterContext = createContext<RouterAdapterContract>(null as unknown as RouterAdapterContract)

/** Gives the components below it the router adapter of the app. */
export function RouterProvider({
  router,
  children,
}: {
  router: RouterAdapterContract
  children: React.ReactNode
}): React.ReactElement {
  return <RouterContext value={router}>{children}</RouterContext>
}

/**
 * Gives the router adapter of the nearest `RouterProvider`, so that a block
 * or a custom page renders its `Link`, reads the location, or navigates.
 */
export function useRouter(): RouterAdapterContract {
  return use(RouterContext)
}

/**
 * Block navigation through the adapter while `when` is true, for example
 * while a form has unsaved changes. Show a confirmation dialog when
 * `blocked` is true. Call `proceed` to leave or `reset` to stay.
 */
export function useLeaveWarning(when: boolean): Blocker {
  return useRouter().useBlocker(when)
}
