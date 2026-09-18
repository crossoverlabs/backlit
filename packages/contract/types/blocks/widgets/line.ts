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
 * The fields a line chart reads. `x` places each row on the axis: a date
 * draws a time axis, an enum draws its option labels, a text or a number
 * draws its value. `series` are number fields, one line each, in the theme's
 * chart colour of their index. Their labels name the legend and the tooltip
 * rows, and their formats draw the ticks and the values.
 */
export type LineChartFields = {
  x: Field
  series: NumberField[]
}

/**
 * The options of a line chart ([[0176]], [[0190]]): the props of the
 * `LineChart` of the design system, less what a field or the theme decides.
 * Each option has the name and the default of its prop. Every member is
 * optional and the node carries only what the author set.
 */
export type LineChartOptions = {
  /** Draws the x axis ticks. Absent means true. */
  showXAxis?: boolean
  /** Draws the y axis ticks. Absent means true. */
  showYAxis?: boolean
  /** Draws the horizontal grid lines. Absent means true. */
  showGridLines?: boolean
  /** Draws the legend above the plot. Absent means true. */
  showLegend?: boolean
  /** Shows the tooltip on hover. Absent means true. */
  showTooltip?: boolean
  /** Draws only the first and the last tick of the x axis. Absent means false. */
  startEndOnly?: boolean
  /**
   * How the x axis selects the ticks that it has space for. Absent means
   * `equidistantPreserveStart`.
   */
  intervalType?: 'equidistantPreserveStart' | 'preserveStartEnd'
  /**
   * Fits the start of the y axis to the data. Absent means false, and the
   * axis starts at zero.
   */
  autoMinValue?: boolean
  /** The start of the y axis. Absent means zero. */
  minValue?: number
  /** The end of the y axis. Absent means the largest value. */
  maxValue?: number
  /**
   * Draws a line across a point that has no value. Absent means false, and
   * the line has a gap.
   */
  connectNulls?: boolean
  /** How the line joins its points. Absent means `linear`. */
  curveType?: 'linear' | 'monotone' | 'step'
}

/**
 * A value over an axis ([[0176]]): one point per row, one line per series.
 * It takes the series shape the chart kinds share, rows of aggregates read
 * through fields, in the order the rows come. The widget around it names it
 * ([[0172]]).
 */
export type LineChart = {
  kind: 'line'
  fields: LineChartFields
  options?: LineChartOptions
  /**
   * The distinct target nodes that occurred anywhere in this chart's data,
   * in first-occurrence order ([[0129]]). A row's `$click` references a
   * member by index. Absent when no row produced a target.
   */
  targets?: TargetDefinition[]
  data: RecordRow[]
}
