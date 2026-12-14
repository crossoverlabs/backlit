/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The node type of each block, keyed by its kind. It is empty: each block
 * adds its node type by declaration merging, and `protocol` names no block.
 * A stock block adds its node type in the same way as a block from outside
 * Backlit.
 *
 * The key of each member is the `kind` of its node. A block that holds other
 * blocks puts them in `slots`, as named lists of `Slot`.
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

/**
 * What each block has. Code that walks any block, declared or not, takes a
 * `BlockShape`, not a `Block`.
 */
export type BlockShape = {
  kind: string
  /** The named lists of the nodes that the block holds. */
  slots?: Record<string, Slot>
}

/**
 * A named part of a page with its own address, so that the client refreshes
 * it alone. It is not a block. A slot holds it next to blocks, and a zone can
 * hold other zones.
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
  /** Finds the zone on the page, for a refresh. */
  id: string
  /** The address that the client calls to render the zone again. */
  address: {
    resource: string
    zone: string
    /** The values of the params of the zone, in their order. */
    args: string[]
  }
  slots: { content: Slot }
}

/** A list of nodes that a block, a zone or a response holds. */
export type Slot = (Block | ZoneNode)[]
