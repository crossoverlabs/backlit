/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { StatBlock } from './stat_block.tsx'
import { TableBlock } from './table_block.tsx'
import { ZoneBlock } from './zone_block.tsx'
import { SectionBlock } from './section_block.tsx'
import { WidgetGroupBlock } from './widget_group_block.tsx'
import type { BlockNode, BlockRegistry } from '../types.ts'

const warnedKinds = new Set<string>()

/**
 * Rendered when a node kind has no block — a one-time dev warning and nothing
 * else, so an unmapped kind never throws in the render path. The block-tier
 * mirror of the primitives' `FallbackDisplay`; not exported, it reaches the
 * renderer as the registry's `fallback` entry.
 */
function FallbackBlock({ node }: { node: BlockNode }): null {
  if (!warnedKinds.has(node.kind)) {
    warnedKinds.add(node.kind)
    console.warn(`[backlit] no block registered for node kind "${node.kind}".`)
  }
  return null
}

/**
 * The blocks a renderer ships with, keyed by node kind. Layered under a host's
 * `blocks` overrides by the provider, the same way `displayPrimitives` seeds the
 * primitive registry. Kept apart from the context module on purpose: a block
 * reads the context through `useBacklit`, so folding the blocks into that module
 * would cycle context → blocks → context.
 */
export const builtinBlocks: BlockRegistry = {
  'zone': ZoneBlock,
  'stat': StatBlock,
  'table': TableBlock,
  'section': SectionBlock,
  'widget-group': WidgetGroupBlock,
  'fallback': FallbackBlock,
}
