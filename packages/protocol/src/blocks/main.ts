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
 * A region of a page that the client can refresh independently. Zones can share
 * a slot with blocks and contain other zones.
 *
 * ```json
 * {
 *   "kind": "zone",
 *   "id": "invoices_totals_42",
 *   "address": { "resource": "invoices", "zone": "totals", "args": ["42"] },
 *   "slots": { "content": [] }
 * }
 * ```
 */
export type ZoneNode = {
  kind: 'zone'
  /** Identifies the zone to refresh on the page. */
  id: string
  /** The address to request when refreshing the zone. */
  address: ZoneAddress
  slots: { content: Slot }
}

/** An ordered list of nodes in a block, zone or response. */
export type Slot = (Block | ZoneNode)[]
