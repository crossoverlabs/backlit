/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { BlockShape } from '@usebacklit/protocol'
import { useReportDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import type { BlockProps } from '../types.ts'

/**
 * Render the component registered for this block kind. If none is registered,
 * report a defect and render the fallback block if the app supplies one.
 */
export function BlockNode({ node }: { node: BlockShape }): React.ReactElement | null {
  const { components } = useBacklit()
  const registry = components as Record<string, React.ComponentType<BlockProps> | undefined>
  // Ignore inherited registry keys such as `constructor`.
  const Component = Object.hasOwn(registry, node.kind) ? registry[node.kind] : undefined

  useReportDefect(
    Component === undefined ? `no component for block kind "${node.kind}".` : undefined
  )

  const BlockComponent = Component ?? components.fallbackBlock
  return BlockComponent === undefined ? null : <BlockComponent node={node} />
}
