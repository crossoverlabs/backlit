/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { createContext, use, useMemo } from 'react'

import { E_MISSING_ROUTER_PROVIDER } from '../errors.ts'
import type { NavigationBlocker, RouterAdapterContract } from '../types.ts'
import { UrlBuilder } from '../url_builder.ts'

type RouterConfig = {
  router: RouterAdapterContract
  urls: UrlBuilder
}

const RouterContext = createContext<RouterConfig | null>(null)

/**
 * Gives the components below it the router adapter of the app and the
 * optional browser `basePath` under which Backlit views are mounted.
 */
export function RouterProvider({
  router,
  basePath = '',
  children,
}: {
  router: RouterAdapterContract
  basePath?: string | undefined
  children: React.ReactNode
}): React.ReactElement {
  const config = useMemo<RouterConfig>(
    () => ({ router, urls: new UrlBuilder(basePath) }),
    [router, basePath]
  )
  return <RouterContext value={config}>{children}</RouterContext>
}

/** Read the internal router config, throwing `E_MISSING_ROUTER_PROVIDER` outside a provider. */
function useRouterConfig(): RouterConfig {
  const config = use(RouterContext)
  if (config === null) {
    throw new E_MISSING_ROUTER_PROVIDER()
  }
  return config
}

/**
 * Gives the router adapter of the nearest `RouterProvider`, so that a block
 * or a custom page renders its `Link`, reads the location, or navigates.
 * Throws `E_MISSING_ROUTER_PROVIDER` outside a provider.
 */
export function useRouter(): RouterAdapterContract {
  return useRouterConfig().router
}

/**
 * Gives the browser `UrlBuilder` for the nearest `RouterProvider`.
 * Throws `E_MISSING_ROUTER_PROVIDER` outside a provider.
 */
export function useBrowserUrls(): UrlBuilder {
  return useRouterConfig().urls
}

/**
 * Block navigation through the active router adapter while `shouldBlock` is
 * true, for example while a form has unsaved changes. Show a confirmation
 * dialog when `isBlocked` is true. Call `proceed` to leave or `cancel` to stay.
 */
export function useNavigationBlocker(shouldBlock: boolean): NavigationBlocker {
  return useRouter().useNavigationBlocker(shouldBlock)
}
