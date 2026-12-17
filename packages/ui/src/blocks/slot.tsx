/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { Slot as SlotNodes } from '@usebacklit/protocol'

import { BlockNode } from './block_node.tsx'
import { Zone } from './zone.tsx'

/**
 * Render each node in order. Use the registered component for each block kind
 * and wrap each zone around its own slot. Block components can render nested
 * slots with `Slot`.
 *
 * @example
 * ```tsx
 * function Card({ node }: BlockProps<Blocks['card']>) {
 *   return <section><Slot nodes={node.slots.content} /></section>
 * }
 * ```
 */
export function Slot({ nodes }: { nodes: SlotNodes }): React.ReactElement {
  return (
    <>
      {nodes.map((node, index) =>
        node.kind === 'zone' ? (
          // The zone ID keeps the same zone mounted if its position changes.
          // Prefix it to avoid collisions with numeric block keys.
          <Zone key={`zone:${node.id}`} node={node} />
        ) : (
          // oxlint-disable-next-line react/no-array-index-key -- a block node has no ID in the protocol, and the server sends the whole list again on each render, so its place is the only key it has
          <BlockNode key={index} node={node} />
        )
      )}
    </>
  )
}
