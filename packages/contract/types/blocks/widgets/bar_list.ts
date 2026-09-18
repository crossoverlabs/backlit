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
 * The fields a bar reads. `label` names the bar and draws as text on the
 * bar; an enum draws its option label. `value` is a number field: it gives
 * the width of the bar, and it draws at the end of the row in the format of
 * the field.
 */
export type BarListFields = {
  label: Field
  value: NumberField
}

/**
 * The options of a bar list ([[0190]]): the props of the `BarList` of the
 * design system, less what a field decides. Each option has the name and the
 * default of its prop. Every member is optional and the node carries only
 * what the author set.
 */
export type BarListOptions = {
  /**
   * The order of the bars by their value. `none` keeps the order of the
   * rows. Absent means `descending`.
   */
  sortOrder?: 'ascending' | 'descending' | 'none'
}

/**
 * A ranked list of quantities ([[0164]], [[0190]]): one bar per row, its
 * width the share of the value in the largest value. It takes the series
 * shape the chart kinds share, rows of aggregates read through fields, and
 * draws itself with no axis, no tick, and no tooltip. The widget around it
 * names it ([[0172]]).
 *
 * A row can have a `$color`, which is a `ChartColor`: the number of the
 * series colour token that its bar draws in. A row without it draws in the
 * first colour.
 */
export type BarListChart = {
  kind: 'bar-list'
  fields: BarListFields
  options?: BarListOptions
  /**
   * The distinct target nodes that occurred anywhere in this chart's data,
   * in first-occurrence order ([[0129]]). A row's `$click` references a
   * member by index. Absent when no row produced a target.
   */
  targets?: TargetDefinition[]
  data: RecordRow[]
}
