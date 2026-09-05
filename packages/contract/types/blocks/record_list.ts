/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../fields/main.ts'
import type { TargetDefinition } from '../targets.ts'
import type { PaginationMember, RecordRow, SortingMember } from './rows.ts'

/** One row of a record list's data. The same row a table sends ([[0159]]). */
export type RecordListRow = RecordRow

/** How tight the rows of a list are. `compact` drops the description line. */
export type ListDensity = 'default' | 'compact'

/**
 * The fields a row draws, by position ([[0159]]). Each position holds the
 * field nodes it draws, in order. A field can appear in two positions with
 * two configurations; its value exists once on the row, under its name.
 *
 * `leading` and `trailing` hold one field or a stacked pair: the first is
 * the value, the second draws under it. `title` and `description` hold one
 * field or several on one line, joined with a middle dot. `meta` holds up to
 * four small values.
 */
export type RecordListFields = {
  leading?: Field[]
  title: Field[]
  description?: Field[]
  meta?: Field[]
  trailing?: Field[]
}

/**
 * A list of records: every row is read through the same fields ([[0159]]).
 * Its counterpart, the item list, describes each row on its own.
 */
export type RecordListNode = {
  kind: 'record-list'
  /** The fields the rows are read through, at the positions they fill. */
  fields: RecordListFields
  /** Absent means `default`. */
  density?: ListDensity
  /**
   * The distinct target nodes that occurred anywhere in this list's data,
   * in first-occurrence order ([[0129]]). Target values on the rows
   * reference a member by index and merge into it at render. Absent when
   * no row produced a target.
   */
  targets?: TargetDefinition[]
  pagination?: PaginationMember
  sorting?: SortingMember
  data: RecordListRow[]
}
