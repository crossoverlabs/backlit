/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { createContext, use, useMemo, useState } from 'react'
import {
  createDefectReporter,
  DataProvider,
  DefectsProvider,
  RouterProvider,
  UrlStateProvider,
  type DefectReporter,
  type RouterAdapterContract,
} from '@usebacklit/ui-core'
import { defaultIcons, IconsProvider, type IconRegistry } from '@usebacklit/design-system'

import { E_MISSING_BACKLIT_PROVIDER } from './errors.ts'
import { builtinBlocks } from './components/blocks/builtin_blocks.ts'
import { builtinFields } from './components/fields/builtin_fields.ts'
import type { BacklitContextValue, BlockRegistry, FieldRegistry } from './types.ts'

const BacklitContext = createContext<BacklitContextValue | null>(null)

/** Return the field and block registries from the nearest `BacklitProvider`. */
export function useBacklit(): BacklitContextValue {
  const context = use(BacklitContext)
  if (context === null) {
    throw new E_MISSING_BACKLIT_PROVIDER()
  }
  return context
}

/**
 * Provide field and block registries, icons, router, data client, and defect
 * reporting to descendants.
 *
 * Entries in `fields`, `blocks`, and `icons` override the corresponding defaults.
 * `blocks` also registers custom block components looked up by `Slot`.
 *
 * Pass `onDefect` to handle defect reports. The default reporter warns once
 * per distinct message.
 *
 * Set `endpoint` to the server route prefix and `basePath` to the browser path
 * where the app mounts Backlit (default `''`). Each provider owns a private
 * query client.
 */
export function BacklitProvider({
  router,
  endpoint,
  fetch = globalThis.fetch,
  basePath,
  fields,
  blocks,
  icons,
  onDefect,
  children,
}: {
  router: RouterAdapterContract
  endpoint: string
  fetch?: typeof globalThis.fetch
  basePath?: string
  fields?: FieldRegistry
  blocks?: BlockRegistry
  icons?: IconRegistry
  onDefect?: DefectReporter
  children: React.ReactNode
}): React.ReactElement {
  const [defaultReporter] = useState(createDefectReporter)
  const reporter = onDefect ?? defaultReporter

  const value = useMemo<BacklitContextValue>(
    () => ({
      fields: { ...builtinFields, ...fields },
      blocks: { ...builtinBlocks, ...blocks },
    }),
    [fields, blocks]
  )

  const iconRegistry = useMemo(() => ({ ...defaultIcons, ...icons }), [icons])

  return (
    <BacklitContext value={value}>
      <RouterProvider router={router} basePath={basePath}>
        <UrlStateProvider>
          <DataProvider endpoint={endpoint} fetch={fetch}>
            <DefectsProvider reporter={reporter}>
              <IconsProvider icons={iconRegistry}>{children}</IconsProvider>
            </DefectsProvider>
          </DataProvider>
        </UrlStateProvider>
      </RouterProvider>
    </BacklitContext>
  )
}
