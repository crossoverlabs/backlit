/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneAddress } from '../addresses.ts'
import type { CalloutBlock } from './callout.ts'

export type * from './callout.ts'

/**
 * Register block node types by kind. Extend this interface through declaration
 * merging to add a block kind. Each key must match the node’s `kind`. Use named
 * slots for nested nodes.
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface Blocks {
 *     note: { kind: 'note'; title: string; slots: { content: Slot } }
 *   }
 * }
 * ```
 */
export interface Blocks {
  callout: CalloutBlock
}

/**
 * A node that shows content on a page. It is the union of the node types in
 * `Blocks`, as `Field` is the union of the node types in `Fields`. A node of
 * a kind that no block declares is not a `Block`.
 */
export type Block = Blocks[keyof Blocks]

/** Common properties for traversing blocks, including unregistered kinds. */
export type BlockShape = {
  kind: string
  /** Named lists of child nodes. */
  slots?: Partial<Record<string, Slot>>
}

/**
 * An embedded zone placed inside a view or another zone. Carries a stable
 * server-derived `id`, the zone’s address for independent refresh, and its
 * rendered content slot. Embeds can share a slot with blocks and contain other
 * embeds.
 *
 * ```json
 * {
 *   "kind": "embed",
 *   "id": "totals",
 *   "address": { "resource": "invoices", "zone": "totals", "args": ["42"] },
 *   "slots": { "content": [] }
 * }
 * ```
 */
export type EmbedNode = {
  kind: 'embed'
  /** Stable embed identity scoped to the request tree. */
  id: string
  /** The address to request when refreshing the embedded zone. */
  address: ZoneAddress
  slots: { content: Slot }
}

/** An ordered list of nodes in a block, embed, or response. */
export type Slot = (Block | EmbedNode)[]
