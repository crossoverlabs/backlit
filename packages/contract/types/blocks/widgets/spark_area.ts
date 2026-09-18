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

/**
 * The fields a spark area chart reads. `x` gives the position of each row.
 * `series` are number fields, one area each, in the theme's chart colour of
 * their index. The chart draws no text, so the label of the first series is
 * its accessible name.
 */
export type SparkAreaChartFields = {
  x: Field
  series: NumberField[]
}

/**
 * The options of a spark area chart ([[0190]]): the props of the
 * `SparkAreaChart` of the design system, less what the theme decides. Each
 * option has the name and the default of its prop. Every member is optional
 * and the node carries only what the author set.
 */
export type SparkAreaChartOptions = {
  /** How the area below the line is filled. Absent means `gradient`. */
  fill?: 'gradient' | 'solid' | 'none'
  /** How the line joins its points. Absent means `linear`. */
  curveType?: 'linear' | 'monotone' | 'step'
  /**
   * Fits the start of the value scale to the data. Absent means false, and
   * the scale starts at zero.
   */
  autoMinValue?: boolean
  /** The start of the value scale. Absent means zero. */
  minValue?: number
  /** The end of the value scale. Absent means the largest value. */
  maxValue?: number
  /**
   * Draws a line across a point that has no value. Absent means false, and
   * the line has a gap.
   */
  connectNulls?: boolean
}

/**
 * A small area chart next to a figure ([[0172]], [[0190]]): one point per
 * row, one area per series. It draws no axis, no tooltip, and no legend. It
 * shows the direction of the figure and is not for the reading of values. It
 * has no target, because the chart takes no pointer events.
 */
export type SparkAreaChart = {
  kind: 'spark-area'
  fields: SparkAreaChartFields
  options?: SparkAreaChartOptions
  data: RecordRow[]
}
