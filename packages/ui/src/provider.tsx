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

import { TableBlock } from './blocks/table_block.tsx'
import { BacklitContext, defaultRegistry } from './context.ts'
import type { BacklitProviderProps, BacklitRegistry, BlockRegistry } from './types.ts'

/** The blocks a renderer ships with, layered under a host's `blocks` overrides. */
const builtinBlocks: BlockRegistry = { table: TableBlock }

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
