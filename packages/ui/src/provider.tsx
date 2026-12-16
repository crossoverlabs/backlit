/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo, useState } from 'react'
import {
  createDefectReporter,
  DataProvider,
  DefectsProvider,
  RouterProvider,
  type DefectReporter,
  type RouterAdapterContract,
} from '@usebacklit/ui-core'
import { defaultIcons, IconsProvider, type IconRegistry } from '@usebacklit/design-system'

import { BacklitContext, BasePathContext } from './context.ts'
import { builtinComponents } from './fields/registry.ts'
import type { BacklitContextValue, ComponentRegistry } from './types.ts'

/**
 * Gives the components below it the Backlit context.
 *
 * `router` is the router adapter of the app, such as `tanstackRouter` of
 * `@usebacklit/ui/tanstack-router` or `nextRouter` of `@usebacklit/ui/next`.
 * Backlit learns the location and changes it only through it, and
 * `useRouter()` gives it to a block or a custom page.
 * `components` is the app's field and block components. They are layered
 * over the built-in ones, so the app replaces only the entries it gives.
 * `Slot` renders each block through the component of its kind in
 * `components`. `icons` is layered over the default icons in the same way as
 * `components`, so the app adds or replaces only the icons it gives.
 * `onDefect` receives each defect that a component finds, through the
 * `DefectsProvider` of `ui-core`. Without it, each defect is written once to
 * the console.
 *
 * `endpoint` is the prefix of the routes of the Backlit server, such as
 * `'/backlit'`. `fetch` sends each request to it, and it is the `fetch` of
 * the platform by default. A request is slow after `slowAfter` milliseconds,
 * 3000 by default. `basePath` is the path under which the app shows Backlit,
 * such as `'/admin'`, and `''` by default. `useManifest`, `useView`,
 * `useZone`, `useViewAddress` and `useRefresh` read them. The provider holds one query
 * client, and the app does not see it.
 */
export function BacklitProvider({
  router,
  endpoint,
  fetch = globalThis.fetch,
  slowAfter,
  basePath,
  components,
  icons,
  onDefect,
  children,
}: {
  router: RouterAdapterContract
  endpoint: string
  fetch?: typeof globalThis.fetch
  slowAfter?: number
  basePath?: string
  components?: ComponentRegistry
  icons?: IconRegistry
  onDefect?: DefectReporter
  children: React.ReactNode
}): React.ReactElement {
  const [defaultReporter] = useState(createDefectReporter)
  const reporter = onDefect ?? defaultReporter

  const value = useMemo<BacklitContextValue>(
    () => ({ components: { ...builtinComponents, ...components } }),
    [components]
  )

  const iconRegistry = useMemo(() => ({ ...defaultIcons, ...icons }), [icons])

  return (
    <BacklitContext value={value}>
      <BasePathContext value={basePath ?? ''}>
        <RouterProvider router={router}>
          <DataProvider
            endpoint={endpoint}
            fetch={fetch}
            {...(slowAfter !== undefined && { slowAfter })}
            {...(basePath !== undefined && { basePath })}
          >
            <DefectsProvider reporter={reporter}>
              <IconsProvider icons={iconRegistry}>{children}</IconsProvider>
            </DefectsProvider>
          </DataProvider>
        </RouterProvider>
      </BasePathContext>
    </BacklitContext>
  )
}
