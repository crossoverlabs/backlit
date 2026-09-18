/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import Macroable from '@poppinss/macroable'

import { SparkAreaChartBuilder } from './spark_area.ts'
import { BarListChartBuilder } from './bar_list.ts'
import { CategoryBarChartBuilder } from './category_bar.ts'
import { LineChartBuilder } from './line.ts'

/**
 * The factory behind the `charts` export: one builder per chart kind
 * ([[0172]]). A chart draws inside a widget, through `widget().setChart()`.
 *
 * It is macroable, so a host can add a builder for its own chart kind with
 * `ChartsFactory.macro('gauge', ...)`, declare the method's type through
 * `declare module '@backlit/sdk'`, and add the node to `Charts`.
 */
export class ChartsFactory extends Macroable {
  /**
   * Defines a spark area chart from the rows it plots, one point each: a
   * small area chart next to a figure, with no axis and no tooltip.
   */
  sparkArea<Row extends Record<string, unknown>>(data: Row[]) {
    return new SparkAreaChartBuilder(data)
  }

  /**
   * Defines a category bar from one record: the parts of one total, one
   * segment for each number field.
   */
  categoryBar<Row extends Record<string, unknown>>(data: Row) {
    return new CategoryBarChartBuilder(data)
  }

  /**
   * Defines a bar list from the rows it ranks. The rows come first so their
   * type reaches the click callback ([[0127]]).
   */
  barList<Row extends Record<string, unknown>>(data: Row[]) {
    return new BarListChartBuilder(data)
  }

  /**
   * Defines a line chart from the rows it plots, one point each. The rows
   * come first so their type reaches the click callback ([[0127]]).
   */
  line<Row extends Record<string, unknown>>(data: Row[]) {
    return new LineChartBuilder(data)
  }
}

/** The chart builders, and where a host's own charts are added. */
export const charts = new ChartsFactory()
