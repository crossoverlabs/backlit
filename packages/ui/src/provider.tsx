/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'

import { builtinBlocks } from './blocks/registry.ts'
import { BacklitContext, defaultRegistry } from './context.ts'
import type { BacklitProviderProps, BacklitRegistry } from './types.ts'

/**
 * Shares the registries a renderer resolves against. A host passes partial
 * `primitives` and `blocks` maps; each is merged over the built-in defaults, so
 * an override names only what it replaces.
 */
export function BacklitProvider({
  primitives,
  blocks,
  children,
}: BacklitProviderProps): React.ReactElement {
  const value = useMemo<BacklitRegistry>(
    () => ({
      primitives: { ...defaultRegistry.primitives, ...primitives },
      blocks: { ...builtinBlocks, ...blocks },
    }),
    [primitives, blocks]
  )

  return <BacklitContext value={value}>{children}</BacklitContext>
}
