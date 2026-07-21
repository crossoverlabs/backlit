/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { useBacklit } from '../context.ts'
import type { BacklitNodeProps, BlockComponent } from '../types.ts'

/**
 * Renders a protocol node by resolving its block from the registry. A node kind
 * with no block warns and renders nothing rather than throwing. Block dispatch
 * needs a `BacklitProvider`; without one the block registry is empty.
 */
export function BacklitNode({ node }: BacklitNodeProps): React.ReactElement | null {
  const { blocks } = useBacklit()
  const Block = blocks[node.kind] as BlockComponent | undefined

  if (!Block) {
    console.warn(`[backlit] no block registered for node kind "${node.kind}".`)
    return null
  }

  return <Block node={node} />
}
