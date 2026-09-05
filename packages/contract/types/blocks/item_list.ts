/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../fields/main.ts'
import type { PaginationMember } from './rows.ts'
import type { ListDensity } from './record_list.ts'
import type { LinkTarget, Target } from '../targets.ts'

/**
 * One field node and the value it draws, side by side. The field is the
 * node its builder produced; the renderer draws the value through the
 * field's kind, the same as a record list does with a row value.
 */
export type ListEntry = { field: Field; value: unknown }

/**
 * One row of an item list ([[0161]]). The item is complete on its own:
 * it carries the entries for each position it fills, and its targets in
 * full. Nothing on the node describes it, and no other item shares
 * anything with it.
 *
 * The positions are the record list's ([[0159]]), with the same limits:
 * `leading` and `trailing` hold one entry or a stacked pair, `title` and
 * `description` hold one entry or several on one line, `meta` holds up
 * to four.
 */
export type ListItem = {
  leading?: ListEntry[]
  title: ListEntry[]
  description?: ListEntry[]
  meta?: ListEntry[]
  trailing?: ListEntry[]
  /** Where the item leads when it is clicked, address and args together. */
  click?: LinkTarget
  /** The item's targets in render order, each complete. */
  actions?: Target[]
}

/**
 * A list of items, each described on its own ([[0161]]). The node has no
 * fields and no target registry: every item carries what it needs. It has
 * no sorting either, because sorting names fields the items do not share.
 */
export type ItemListNode = {
  kind: 'item-list'
  /** Absent means `default`. */
  density?: ListDensity
  pagination?: PaginationMember
  data: ListItem[]
}
