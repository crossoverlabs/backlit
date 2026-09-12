/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SparklineChart } from '@backlit/contract'

import { TO_NODE } from '../../symbols.ts'
import type { Nodeable } from '../../types.ts'

/**
 * Builds the sparkline chart ([[0172]]): the shape behind a figure. It draws
 * no axis, no tooltip, and no legend, so it formats nothing and takes raw
 * values with no field. The values are the constructor argument, since the
 * chart is nothing without them.
 */
export class SparklineChartBuilder implements Nodeable<SparklineChart> {
  /** The values, in order. */
  #values: number[]

  /** The window the values cover, "Last 30 days". */
  #label: string | undefined

  /** Takes the values. Use `charts.sparkline()` rather than constructing directly. */
  constructor(values: number[], options: { label?: string } = {}) {
    this.#values = values
    this.#label = options.label
  }

  /**
   * Builds the sparkline node. The label is left off when none was given.
   */
  [TO_NODE](): SparklineChart {
    return {
      kind: 'sparkline',
      values: this.#values,
      ...(this.#label !== undefined && { label: this.#label }),
    } satisfies SparklineChart
  }
}
