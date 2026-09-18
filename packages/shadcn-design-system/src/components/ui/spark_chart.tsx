import { useId } from 'react'
import { Area, AreaChart as RechartsAreaChart, XAxis, YAxis } from 'recharts'

import { ChartContainer } from './chart.tsx'
import { useReducedMotion } from '../../hooks/use_reduced_motion.ts'
import { CHART_ANIMATION_DURATION, getChartColor, getYAxisDomain } from '../../lib/chart_utils.ts'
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
  /** Marks the chart as stale while newer data loads. */
  pending?: boolean
}

/**
 * Draws a small area chart with no axis, no grid, no legend, and no tooltip.
 * It shows the direction of a figure next to it, and it is not for the
 * reading of values. It follows the `SparkAreaChart` of Tremor: the same prop
 * names, types, and defaults.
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
  pending = false,
  className,
  ...props
}: SparkAreaChartProps) {
  // The id of React can contain characters that a `url(#id)` reference does not accept.
  const gradientId = `spark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const reducedMotion = useReducedMotion()
  const variantClasses = getVariantClasses('cn-spark-area-chart', {})

  return (
    <ChartContainer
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
        {categories.map((category, categoryIndex) => {
          const color = getChartColor(categoryIndex)

          return (
            <Area
              activeDot={false}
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
