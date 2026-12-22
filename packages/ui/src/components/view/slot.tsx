/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { BlockShape, Slot as SlotNodes } from '@usebacklit/protocol'
import { useReportDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../../provider.tsx'
import type { BlockProps } from '../../types.ts'
import { Zone } from './zone.tsx'

/**
 * Render the component registered for this block kind. If none is registered,
 * report a defect and render `blocks.fallback` if supplied.
 */
function BlockNode({ node }: { node: BlockShape }): React.ReactElement | null {
  const { blocks } = useBacklit()
  const registry = blocks as Record<string, React.ComponentType<BlockProps> | undefined>
  // Ignore prototype keys such as `constructor` and the reserved `fallback` entry.
  const Component =
    node.kind !== 'fallback' && Object.hasOwn(registry, node.kind) ? registry[node.kind] : undefined

  useReportDefect(
    Component === undefined ? `no component for block kind "${node.kind}".` : undefined
  )

  const BlockComponent = Component ?? blocks.fallback
  return BlockComponent === undefined ? null : <BlockComponent node={node} />
}

/**
 * Render each node in order. Use the registered component for each block kind
 * and wrap each zone around its own slot. Block components can render nested
 * slots with `Slot`.
 */
export function Slot({ nodes }: { nodes: SlotNodes }): React.ReactElement {
  return (
    <>
      {nodes.map((node, index) =>
        node.kind === 'zone' ? (
          // oxlint-disable-next-line react/no-array-index-key -- a zone node has no wire ID in the protocol, and the server sends the whole list again on each render, so its place is the only key it has
          <Zone key={index} node={node} />
        ) : (
          // oxlint-disable-next-line react/no-array-index-key -- a block node has no ID in the protocol, and the server sends the whole list again on each render, so its place is the only key it has
          <BlockNode key={index} node={node} />
        )
      )}
    </>
  )
}
