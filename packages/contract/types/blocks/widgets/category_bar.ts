/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { RecordRow } from '../rows.ts'
import type { NumberField } from '../../fields/number.ts'

/**
 * The fields a category bar reads. `values` are number fields of one record,
 * one segment each, in the theme's chart colour of their index. The label of
 * a field names its segment in the legend, and the format of the first field
 * draws every number.
 */
export type CategoryBarFields = {
  values: NumberField[]
}

/**
 * The options of a category bar ([[0190]]): the props of the `CategoryBar`
 * of the design system, less what a field or the theme decides. Each option
 * has the name and the default of its prop. Every member is optional and the
 * node carries only what the author set.
 */
export type CategoryBarOptions = {
  /** Draws the scale of running totals above the bar. Absent means true. */
  showLabels?: boolean
  /**
   * How the legend below the bar draws: one row for each segment, or one row
   * for all segments. Absent means `vertical`.
   */
  legendLayout?: 'vertical' | 'horizontal'
  /**
   * A position on the bar, in the unit of the values. `tooltip` is the text
   * that the marker shows on hover and on focus.
   */
  marker?: { value: number; tooltip?: string }
}

/**
 * The parts of one total ([[0190]]): one bar that is divided into a segment
 * per value, with a legend below it. The author selects the segments and
 * their order, so a segment keeps its colour when its value is zero.
 *
 * `data` is one record and not a list of rows, which is the difference from
 * the other chart kinds. It has no target, because a segment takes no
 * pointer events. The widget around it names it ([[0172]]).
 */
export type CategoryBarChart = {
  kind: 'category-bar'
  fields: CategoryBarFields
  options?: CategoryBarOptions
  data: RecordRow
}
