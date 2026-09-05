/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field } from '../../fields/main.ts'
import type { RecordRow } from '../rows.ts'
import type { NumberField } from '../../fields/number.ts'
import type { TargetDefinition } from '../../targets.ts'

/**
 * The fields a bar reads. `label` names the bar and draws as text; an enum
 * draws its option label. `values` are number fields: the first drives the
 * fill, and every one draws as a column at the end of the row, in order.
 * Their labels form the header row.
 */
export type BarListFields = {
  label: Field
  values: NumberField[]
}

/**
 * A ranked list of quantities: one bar per row, its fill the first value's
 * share of `max`. The first chart widget; it takes the series shape the
 * chart widgets share, rows of aggregates read through fields, and draws
 * itself with no axis, no tick, and no tooltip.
 */
export type BarListWidget = {
  kind: 'bar-list'
  /** The heading, for a bar list inside a widget group. A panel titles it otherwise. */
  title?: string
  fields: BarListFields
  /** The value a full bar stands for. Absent means the largest row's value. */
  max?: number
  /**
   * The distinct target nodes that occurred anywhere in this widget's data,
   * in first-occurrence order ([[0129]]). A row's `$click` references a
   * member by index. Absent when no row produced a target.
   */
  targets?: TargetDefinition[]
  data: RecordRow[]
}
