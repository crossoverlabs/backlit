/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { Chart } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { SparkAreaChart } from './spark_area_chart.tsx'
import { BarListChart } from './bar_list_chart.tsx'
import { CategoryBarChart } from './category_bar_chart.tsx'
import { LineChart } from './line_chart.tsx'
import type { ChartRegistry } from '../types.ts'

const warnedKinds = new Set<string>()

/**
 * Draws in the place of a chart whose kind has no component registered
 * ([[0031]]). It names the kind, and warns once in development with the
 * extensions that were present, so a missing client half reads as what it
 * is. The widget's context and stat draw as normal around it.
 *
 * It is not exported: it is reached as the registry's `fallback` entry,
 * which is also how an application replaces it.
 */
function FallbackChart({ node }: { node: Chart }): React.ReactElement {
  const { extensions } = useBacklit()

  if (!warnedKinds.has(node.kind)) {
    warnedKinds.add(node.kind)
    const installed = extensions.map((extension) => extension.name).join(', ') || 'none'
    console.warn(
      `[backlit] no chart registered for kind "${node.kind}". Extensions installed: ${installed}.`
    )
  }

  return (
    <p className="text-muted-foreground text-sm" data-slot="chart-fallback">
      No chart for kind &ldquo;{node.kind}&rdquo;.
    </p>
  )
}

/**
 * The components Backlit draws each chart kind with, which a host's own
 * entries are layered on top of ([[0172]]). A chart is not a block: the
 * widget block looks its kind up here and never through `BacklitNode`.
 */
export const builtinCharts: ChartRegistry = {
  'spark-area': SparkAreaChart,
  'bar-list': BarListChart,
  'category-bar': CategoryBarChart,
  'line': LineChart,
  'fallback': FallbackChart,
}
