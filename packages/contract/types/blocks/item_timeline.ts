/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ListEntry } from './item_list.ts'
import type { PaginationMember } from './rows.ts'
import type { ListDensity } from './record_list.ts'
import type { LinkTarget, Target } from '../targets.ts'

/**
 * One row of an item timeline ([[0162]]). The item is complete on its own:
 * it carries the entries for each position it fills, and its targets in
 * full. Nothing on the node describes it, and no other item shares
 * anything with it.
 *
 * The positions are the record timeline's, with the same limits: `marker`
 * holds one enum entry, `time` holds one date entry, `title` and
 * `description` hold one entry or several on one line, `meta` holds up to
 * four, `body` holds one.
 */
export type TimelineItem = {
  marker?: ListEntry[]
  time: ListEntry[]
  title: ListEntry[]
  description?: ListEntry[]
  meta?: ListEntry[]
  body?: ListEntry[]
  /** Where the item leads when it is clicked, address and args together. */
  click?: LinkTarget
  /** The item's controls in render order, each complete. */
  actions?: Target[]
}

/**
 * A timeline of items, each described on its own ([[0162]]). The node has
 * no fields and no target registry: every item carries what it needs. It
 * has no sorting either, because sorting names fields the items do not
 * share.
 */
export type ItemTimelineNode = {
  kind: 'item-timeline'
  /** Absent means `default`. */
  density?: ListDensity
  pagination?: PaginationMember
  data: TimelineItem[]
}
