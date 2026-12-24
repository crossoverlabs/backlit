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
 * Render each node in order using the component registered for its block kind.
 * Key nodes that carry a non-empty string `id` on that ID so mounted state
 * follows the node across reorders, and fall back to the list position
 * otherwise. Block components can render nested slots with `Slot`.
 */
export function Slot({ nodes }: { nodes: SlotNodes }): React.ReactElement {
  return (
    <>
      {nodes.map((node, index) => {
        const nodeId = Object.hasOwn(node, 'id') ? (node as { id?: unknown }).id : undefined
        const hasNonEmptyStringId = typeof nodeId === 'string' && nodeId !== ''
        const nodeKey = hasNonEmptyStringId ? `id:${nodeId}` : `index:${index}`
        return <BlockNode key={nodeKey} node={node} />
      })}
    </>
  )
}
