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
import { Revealed } from './elements/revealed.tsx'
import type { BlockNode, BlockComponent } from './types.ts'

/**
 * Renders one node by looking up the component registered for its kind. A kind
 * with no component registered falls back to the registry's `fallback`, which
 * warns once and draws nothing.
 *
 * A block that carries a reveal condition renders inside `Revealed`, so the
 * decision to show or hide a block is made here once, and no block component
 * reads its own condition.
 *
 * It reads the registry from context, so it has to be rendered inside
 * `BacklitProvider`. Outside one, `useBacklit` throws.
 */
export function BacklitNode({ node }: { node: BlockNode }): React.ReactNode {
  const { blocks } = useBacklit()
  const Block = (blocks[node.kind] ?? blocks.fallback) as BlockComponent | undefined

  if (!Block) {
    return null
  }

  if ('reveal' in node && node.reveal !== undefined) {
    return (
      <Revealed condition={node.reveal}>
        <Block node={node} />
      </Revealed>
    )
  }

  return <Block node={node} />
}
