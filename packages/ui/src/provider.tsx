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
 * Provide the component registry, icons and defect reporter to descendants.
 * Entries in `components` and `icons` override the corresponding defaults.
 * `Slot` looks up each block by kind.
 *
 * Pass `onDefect` to handle reports from `DefectsProvider`. The default reporter
 * warns once per distinct message.
 *
 * The router adapter handles navigation. Pass `tanstackRouter` or `nextRouter`
 * for the corresponding framework. Descendants can access it with `useRouter()`.
 *
 * Set `endpoint` to the server route prefix and `basePath` to the path where
 * the app displays Backlit (default `''`). The provider uses the platform’s
 * `fetch` unless you supply one. Set `slowAfterMilliseconds` to change the
 * default threshold of 3000 ms. Each provider owns a query client.
 */
export function BacklitProvider({
  router,
  endpoint,
  fetch = globalThis.fetch,
  slowAfterMilliseconds,
  basePath,
  components,
  icons,
  onDefect,
  children,
}: {
  router: RouterAdapterContract
  endpoint: string
  fetch?: typeof globalThis.fetch
  slowAfterMilliseconds?: number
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
            {...(slowAfterMilliseconds !== undefined && { slowAfterMilliseconds })}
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
