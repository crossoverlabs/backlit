import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Area, AreaChart as RechartsAreaChart, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps, TooltipValueType } from 'recharts'

import { ChartContainer, ChartTooltip, ChartTooltipContent } from './chart.tsx'
import { useReducedMotion } from '../../hooks/use_reduced_motion.ts'
import {
  CHART_ANIMATION_DURATION,
  defaultValueFormatter,
  getChartColor,
  getChartConfig,
  getYAxisDomain,
} from '../../lib/chart_utils.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type SparkAreaChartProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** The rows. Each row is one point. */
  data: Record<string, unknown>[]
  /** The key of a row that gives the position of the point. */
  index: string
  /** The keys of a row that give the series. Each key is one area. */
  categories: string[]
  /** How the area below the line is filled. */
  fill?: 'gradient' | 'solid' | 'none'
  curveType?: 'linear' | 'monotone' | 'step'
  /** Fits the start of the value scale to the data. Without it the scale starts at zero. */
  autoMinValue?: boolean
  minValue?: number
  maxValue?: number
  /** Draws a line across a point that has no value. Without it the line has a gap. */
  connectNulls?: boolean
  /**
   * Shows the point under the pointer: a dot on the line, and a tooltip with
   * the index of the point and the value of each series.
   */
  showTooltip?: boolean
  /** Changes a value into the text of a tooltip row. */
  valueFormatter?: (value: number) => string
  /** Marks the chart as stale while newer data loads. */
  pending?: boolean
}

/*
 * The tooltip of a spark chart. A spark chart sits in small places, such as a
 * card, and a card cuts off what goes outside it. So the tooltip draws in the
 * body of the page, above the point under the pointer, and not in the chart.
 */
function SparkTooltip({
  chart,
  tooltip,
  categories,
  valueFormatter,
}: {
  chart: HTMLDivElement | null
  tooltip: TooltipContentProps<TooltipValueType, string | number>
  categories: string[]
  valueFormatter: (value: number) => string
}) {
  const { active, payload, label, coordinate } = tooltip
  if (!active || chart === null || coordinate === undefined || payload.length === 0) {
    return null
  }

  const box = chart.getBoundingClientRect()

  return createPortal(
    <div
      data-slot="spark-area-chart-tooltip"
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full"
      style={{ left: box.left + coordinate.x, top: box.top - 6 }}
    >
      <ChartTooltipContent
        active
        payload={payload}
        {...(label === undefined ? {} : { label })}
        config={getChartConfig(categories)}
        formatLabel={(value) => String(value)}
        formatValue={(value) => (typeof value === 'number' ? valueFormatter(value) : String(value))}
      />
    </div>,
    document.body
  )
}

/**
 * Draws a small area chart with no axis, no grid, and no legend. It shows the
 * direction of a figure next to it. It follows the `SparkAreaChart` of
 * Tremor: the same prop names, types, and defaults.
 *
 * `showTooltip` and `valueFormatter` are not props of Tremor. A spark chart
 * has no axis, so the reader cannot tell what a rise means. With
 * `showTooltip` the reader can point at the line and read the index and the
 * value of each point, as in the tooltip of `LineChart`. The index shows as
 * it is, so give the rows an index that reads well, such as "14:00". The
 * tooltip can go outside the chart, because the chart is smaller than it.
 *
 * The area draws from the start to the end when the chart enters. With
 * reduced motion it does not move.
 *
 * The chart has no text, so give it an `aria-label` when the figure next to
 * it does not tell the same thing. The size is `h-12 w-28`. Set a different
 * size with `className`.
 */
function SparkAreaChart({
  data,
  index,
  categories,
  fill = 'gradient',
  curveType = 'linear',
  autoMinValue = false,
  minValue,
  maxValue,
  connectNulls = false,
  showTooltip = false,
  valueFormatter = defaultValueFormatter,
  pending = false,
  className,
  ...props
}: SparkAreaChartProps) {
  // The id of React can contain characters that a `url(#id)` reference does not accept.
  const gradientId = `spark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const reducedMotion = useReducedMotion()
  const [chart, setChart] = useState<HTMLDivElement | null>(null)
  const variantClasses = getVariantClasses('cn-spark-area-chart', {})

  return (
    <ChartContainer
      ref={setChart}
      data-slot="spark-area-chart"
      role="img"
      pending={pending}
      initialDimension={{ width: 112, height: 48 }}
      className={cn('aspect-auto h-12 w-28', className, variantClasses)}
      {...props}
    >
      <RechartsAreaChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <XAxis hide dataKey={index} />
        <YAxis hide domain={getYAxisDomain(autoMinValue, minValue, maxValue)} />
        <defs>
          {categories.map((category, categoryIndex) => (
            <linearGradient
              id={`${gradientId}-${categoryIndex}`}
              key={category}
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="5%" stopColor={getChartColor(categoryIndex)} stopOpacity={0.4} />
              <stop offset="95%" stopColor={getChartColor(categoryIndex)} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {showTooltip ? (
          <ChartTooltip
            cursor={false}
            content={(tooltip: TooltipContentProps<TooltipValueType, string | number>) => (
              <SparkTooltip
                chart={chart}
                tooltip={tooltip}
                categories={categories}
                valueFormatter={valueFormatter}
              />
            )}
          />
        ) : null}
        {categories.map((category, categoryIndex) => {
          const color = getChartColor(categoryIndex)

          return (
            <Area
              activeDot={
                showTooltip
                  ? { r: 3, fill: color, stroke: 'var(--background)', strokeWidth: 1.5 }
                  : false
              }
              connectNulls={connectNulls}
              dataKey={category}
              dot={false}
              fill={fill === 'gradient' ? `url(#${gradientId}-${categoryIndex})` : color}
              fillOpacity={fill === 'gradient' ? 1 : fill === 'solid' ? 0.3 : 0}
              animationDuration={CHART_ANIMATION_DURATION}
              isAnimationActive={!reducedMotion}
              key={category}
              stroke={color}
              strokeWidth={2}
              type={curveType}
            />
          )
        })}
      </RechartsAreaChart>
    </ChartContainer>
  )
}

export type { SparkAreaChartProps }
export { SparkAreaChart }
