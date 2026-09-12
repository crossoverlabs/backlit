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
 * A ranked list of quantities ([[0164]]): one bar per row, its fill the
 * first value's share of `max`. It takes the series shape the chart kinds
 * share, rows of aggregates read through fields, and draws itself with no
 * axis, no tick, and no tooltip. The widget around it names it ([[0172]]).
 */
export type BarListChart = {
  kind: 'bar-list'
  fields: BarListFields
  /** The value a full bar stands for. Absent means the largest row's value. */
  max?: number
  /**
   * The distinct target nodes that occurred anywhere in this chart's data,
   * in first-occurrence order ([[0129]]). A row's `$click` references a
   * member by index. Absent when no row produced a target.
   */
  targets?: TargetDefinition[]
  data: RecordRow[]
}
