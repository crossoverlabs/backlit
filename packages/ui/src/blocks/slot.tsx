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
 * Renders the nodes of a slot, in their order: each block through the
 * component of its kind in the `components` of `BacklitProvider`, and each
 * zone around its own slot. A block component renders its own `slots` with
 * `Slot`.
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
          // A zone keeps its ID as its key, so a refresh of a zone keeps the
          // state of the blocks around it. The prefix keeps it apart from the
          // index of a block.
          <Zone key={`zone:${node.id}`} node={node} />
        ) : (
          // oxlint-disable-next-line react/no-array-index-key -- a block node has no ID in the protocol, and the server sends the whole list again on each render, so its place is the only key it has
          <BlockNode key={index} node={node} />
        )
      )}
    </>
  )
}
