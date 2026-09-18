/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { WidgetNode } from './widget.ts'
import type { SparkAreaChart } from './spark_area.ts'
import type { BarListChart } from './bar_list.ts'
import type { CategoryBarChart } from './category_bar.ts'
import type { LineChart } from './line.ts'

/**
 * The registry of chart kinds, keyed by each kind's `kind` discriminant
 * ([[0172]]). A chart is not a block: it draws inside a widget, through the
 * client's chart registry, and never through `BacklitNode`. It is augmented
 * the same way `Fields` and `Blocks` are ([[0018]]):
 *
 * ```ts
 * declare module '@backlit/contract' {
 *   interface Charts {
 *     gauge: GaugeChart
 *   }
 * }
 * ```
 */
export interface Charts {
  'spark-area': SparkAreaChart
  'bar-list': BarListChart
  'category-bar': CategoryBarChart
  'line': LineChart
}

/**
 * The number of a series colour token of the theme: `3` is `--chart-3`. It is
 * not a colour value. The theme decides the colour, so no colour is on the
 * wire ([[0175]]).
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

/** Every chart kind. */
export type Chart = Charts[keyof Charts]

/**
 * The one widget kind ([[0172]]). It is named as the family it once was
 * ([[0058]]) because a `widget-group`'s slot and the SDK's producers are
 * written against it; a host adds to the family by adding a chart kind, not
 * a widget kind.
 */
export type Widget = WidgetNode

export * from './widget.ts'
export * from './spark_area.ts'
export * from './bar_list.ts'
export * from './category_bar.ts'
export * from './line.ts'
