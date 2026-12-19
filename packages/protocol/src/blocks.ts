/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ZoneTargetAddress } from './targets.ts'

/**
 * Register block node types by kind. Both built-in and third-party blocks extend
 * this empty interface through declaration merging. Each key must match the
 * node’s `kind`. Use named slots for nested nodes.
 *
 * ```ts
 * declare module '@usebacklit/protocol' {
 *   interface Blocks {
 *     note: { kind: 'note'; title: string; slots: { content: Slot } }
 *   }
 * }
 * ```
 */
export interface Blocks {}

/**
 * A node that shows content on a page. It is the union of the node types in
 * `Blocks`, as `Field` is the union of the node types in `Fields`. A node of
 * a kind that no block declares is not a `Block`. With no block declared, it
 * is `never`.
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
 *   "id": "invoices.totals:42",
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
  address: ZoneTargetAddress
  slots: { content: Slot }
}

/** An ordered list of nodes in a block, zone or response. */
export type Slot = (Block | ZoneNode)[]
