/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo, useState } from 'react'
import { createDefectReporter, type DefectReporter } from '@backlit/ui-core'

import { BacklitContext } from './context.ts'
import { builtinComponents } from './fields/registry.ts'
import type { BacklitContextValue, ComponentRegistry } from './types.ts'

/**
 * Gives the components below it the Backlit context.
 *
 * `components` is the app's field components. They are layered over the
 * built-in ones, so the app replaces only the entries it gives. `onDefect`
 * receives each defect that a component finds. Without it, each defect is
 * written once to the console.
 */
export function BacklitProvider({
  components,
  onDefect,
  children,
}: {
  components?: ComponentRegistry
  onDefect?: DefectReporter
  children: React.ReactNode
}): React.ReactElement {
  const [defaultReporter] = useState(createDefectReporter)
  const reporter = onDefect ?? defaultReporter

  const value = useMemo<BacklitContextValue>(
    () => ({ components: { ...builtinComponents, ...components }, onDefect: reporter }),
    [components, reporter]
  )

  return <BacklitContext value={value}>{children}</BacklitContext>
}
