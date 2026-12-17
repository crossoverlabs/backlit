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
import { createDefectReporter, DefectsProvider, type DefectReporter } from '@usebacklit/ui-core'
import { defaultIcons, IconsProvider, type IconRegistry } from '@usebacklit/design-system'

import { BacklitContext } from './context.ts'
import { builtinComponents } from './fields/registry.ts'
import type { BacklitContextValue, ComponentRegistry } from './types.ts'

/**
 * Provide the component registry, icons and defect reporter to descendants.
 * Entries in `components` and `icons` override the corresponding defaults.
 * `Slot` looks up each block by kind.
 *
 * Pass `onDefect` to handle reports from `DefectsProvider`. The default reporter
 * warns once per distinct message.
 */
export function BacklitProvider({
  components,
  icons,
  onDefect,
  children,
}: {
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
      <DefectsProvider reporter={reporter}>
        <IconsProvider icons={iconRegistry}>{children}</IconsProvider>
      </DefectsProvider>
    </BacklitContext>
  )
}
