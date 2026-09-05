/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../fields/main.ts'
import type { ListDensity } from './record_list.ts'
import type { TargetDefinition } from '../targets.ts'
import type { PaginationMember, RecordRow, SortingMember } from './rows.ts'

/** One row of a record timeline's data. The same row a table sends ([[0159]]). */
export type RecordTimelineRow = RecordRow

/**
 * The fields a row draws, by position. Each position holds the field nodes
 * it draws, in order. A field can appear in two positions with two
 * configurations; its value exists once on the row, under its name.
 *
 * `marker` holds one enum field: the option's tone colors the dot on the
 * rail, and its label is the row's assistive text. `time` holds one date
 * field: the event time, drawn by the field's own precision, zone, and
 * variant. `title` and `description` hold one field or several on one
 * line, joined with a middle dot. `meta` holds up to four small values.
 * `body` holds one field, drawn in a card under the header.
 */
export type RecordTimelineFields = {
  marker?: Field[]
  time: Field[]
  title: Field[]
  description?: Field[]
  meta?: Field[]
  body?: Field[]
}

/**
 * A timeline of records: every row is read through the same fields, and
 * the rows draw on one rail in the order given. Its counterpart, the item
 * timeline, describes each row on its own ([[0161]]).
 */
export type RecordTimelineNode = {
  kind: 'record-timeline'
  /** The fields the rows are read through, at the positions they fill. */
  fields: RecordTimelineFields
  /** Absent means `default`. */
  density?: ListDensity
  /**
   * The distinct target nodes that occurred anywhere in this timeline's
   * data, in first-occurrence order ([[0129]]). Target values on the rows
   * reference a member by index and merge into it at render. Absent when
   * no row produced a target.
   */
  targets?: TargetDefinition[]
  pagination?: PaginationMember
  sorting?: SortingMember
  data: RecordTimelineRow[]
}
