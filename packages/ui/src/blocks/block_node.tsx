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
import { useDefect } from '@usebacklit/ui-core'

import { useBacklit } from '../context.ts'
import type { BlockProps } from '../types.ts'

/**
 * Renders one block through the component of its kind. A kind with no
 * component renders `fallbackBlock` of the registry, or nothing when the app
 * gives none, and reports a defect once.
 */
export function BlockNode({ node }: { node: BlockShape }): React.ReactElement | null {
  const { blocks } = useBacklit()
  const registry = blocks as Record<string, React.ComponentType<BlockProps> | undefined>
  // `Object.hasOwn` keeps a kind such as `constructor` off the prototype of the registry.
  const Component = Object.hasOwn(registry, node.kind) ? registry[node.kind] : undefined

  useDefect(Component === undefined ? `no component for block kind "${node.kind}".` : undefined)

  const Shown = Component ?? blocks.fallbackBlock
  return Shown === undefined ? null : <Shown node={node} />
}
