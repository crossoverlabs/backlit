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
import { areaY, defineChart, lineY } from '@tanstack/charts'
import { Chart } from '@tanstack/charts/react'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import type { SparklineChart } from '@backlit/contract'

/** One point of the line: its position in the series and its value. */
type Point = {
  index: number
  value: number
}

/**
 * Draws a `sparkline` chart ([[0172]], [[0173]]): a tiny line with a faint
 * area under it, there to give the figure above it some shape, not to be
 * read precisely. No axis, no grid, no pointer, no tooltip. It draws on the
 * chart library like every chart, in the first colour of the chart family,
 * which the theme sets in CSS. Fewer than two values make no line, and draw
 * nothing.
 */
export function SparklineChart({ node }: { node: SparklineChart }): React.ReactElement | null {
  const definition = useMemo(() => {
    const points: Point[] = node.values.map((value, index) => ({ index, value }))
    const floor = Math.min(...node.values)

    return defineChart({
      marks: [
        areaY(points, { x: 'index', y: 'value', y1: () => floor, fillOpacity: 0.15 }),
        lineY(points, { x: 'index', y: 'value', strokeWidth: 2 }),
      ],
      scales: {
        x: { scale: scaleLinear, axis: false },
        y: { scale: scaleLinear, axis: false },
      },
      margin: 2,
      pointer: false,
      keyboard: false,
      focus: false,
      tooltip: false,
    })
  }, [node.values])

  if (node.values.length < 2) {
    return null
  }

  return (
    <div className="flex flex-col gap-1" data-slot="sparkline">
      <Chart definition={definition} height={40} ariaLabel={node.label ?? 'Trend'} tabIndex={-1} />
      {node.label !== undefined ? (
        <span className="text-muted-foreground text-xs">{node.label}</span>
      ) : null}
    </div>
  )
}
