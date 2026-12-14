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
 * Gives the components below it the Backlit context.
 *
 * `components` is the app's field and block components. They are layered
 * over the built-in ones, so the app replaces only the entries it gives.
 * `Slot` renders each block through the component of its kind in
 * `components`. `icons` is layered over the default icons in the same way as
 * `components`, so the app adds or replaces only the icons it gives.
 * `onDefect` receives each defect that a component finds, through the
 * `DefectsProvider` of `ui-core`. Without it, each defect is written once to
 * the console.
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
