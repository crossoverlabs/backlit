/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { useBacklit } from './context.ts'
import type { BacklitNodeProps, BlockComponent } from './types.ts'

/**
 * Renders a protocol node by resolving its block from the registry, falling back
 * to the registry's `fallback` (which warns once and renders nothing) when a
 * kind has none. Block dispatch needs a `BacklitProvider`; without one the block
 * registry is empty — including its fallback — so the node renders nothing.
 */
export function BacklitNode({ node }: BacklitNodeProps): React.ReactElement | null {
  const { blocks } = useBacklit()
  const Block = (blocks[node.kind] ?? blocks.fallback) as BlockComponent | undefined

  if (!Block) {
    return null
  }

  return <Block node={node} />
}
