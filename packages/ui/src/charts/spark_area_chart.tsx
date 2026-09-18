/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'
import type { SparkAreaChart as SparkAreaChartNode } from '@backlit/contract'
import { SparkAreaChart as SparkAreaChartComponent } from '@backlit/shadcn-design-system/charts'

import { categoriesOf, seriesValuesOf } from './helpers.ts'

/**
 * Connects a `spark-area` chart node to the `SparkAreaChart` of the design
 * system ([[0190]]). It draws nothing itself. The x field gives `index`, each
 * series field gives one category, and the options of the node are the props
 * of the same name.
 *
 * The chart draws no text, so the names of the categories are its accessible
 * name. It fills the width of the widget. A series value that is no quantity
 * is a gap. Fewer than two rows make no area, and draw nothing.
 */
export function SparkAreaChart({ node }: { node: SparkAreaChartNode }): React.ReactElement | null {
  const { x, series } = node.fields
  const categories = useMemo(() => categoriesOf(series), [series])

  const data = useMemo(
    () =>
      node.data.map((row): Record<string, unknown> => ({
        ...seriesValuesOf(row, series, categories),
        [x.name]: row[x.name],
      })),
    [node.data, x, series, categories]
  )

  if (data.length < 2) {
    return null
  }

  return (
    <SparkAreaChartComponent
      {...node.options}
      aria-label={categories.join(', ')}
      categories={categories}
      className="w-full"
      data={data}
      index={x.name}
    />
  )
}
