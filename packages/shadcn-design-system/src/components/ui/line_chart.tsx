import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Dot,
  Label,
  Line,
  LineChart as RechartsLineChart,
  XAxis,
  YAxis,
} from 'recharts'
import type { ActiveDotProps, DotItemDotProps } from 'recharts'

import { ChartContainer, ChartLegendContent, ChartTooltip, ChartTooltipContent } from './chart.tsx'
import { PendingRegion } from './pending_region.tsx'
import { useReducedMotion } from '../../hooks/use_reduced_motion.ts'
import {
  CHART_ANIMATION_DURATION,
  defaultValueFormatter,
  getChartColor,
  getChartConfig,
  getYAxisDomain,
  getYAxisWidth,
} from '../../lib/chart_utils.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The value that `onValueChange` gives. `eventType` is `dot` for a click on a
 * point and `category` for a click on a legend item. A `dot` event also has
 * the keys of the data row of the point. The value is `null` when the
 * selection is removed.
 */
type LineChartEventProps =
  | ({
      eventType: 'dot' | 'category'
      categoryClicked: string
    } & Record<string, unknown>)
  | null

type LineChartProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** The rows. Each row is one point on the x axis. */
  data: Record<string, unknown>[]
  /** The key of a row that gives the x axis value. */
  index: string
  /** The keys of a row that give the series. Each key is one line and one legend label. */
  categories: string[]
  /** Changes a value into the text of a y axis tick and of a tooltip row. */
  valueFormatter?: (value: number) => string
  xAxisLabel?: string
  yAxisLabel?: string
  showXAxis?: boolean
  showYAxis?: boolean
  showGridLines?: boolean
  showLegend?: boolean
  showTooltip?: boolean
  /** Shows only the first and the last tick of the x axis. */
  startEndOnly?: boolean
  /** How the x axis selects the ticks that it has space for. */
  intervalType?: 'equidistantPreserveStart' | 'preserveStartEnd'
  /** Fits the start of the y axis to the data. Without it the axis starts at zero. */
  autoMinValue?: boolean
  minValue?: number
  maxValue?: number
  allowDecimals?: boolean
  /** Draws a line across a point that has no value. Without it the line has a gap. */
  connectNulls?: boolean
  curveType?: 'linear' | 'monotone' | 'step'
  /** Makes the points and the legend items selectable, and gives each selection. */
  onValueChange?: (value: LineChartEventProps) => void
  /** Marks the chart as stale while newer data loads. */
  pending?: boolean
}

type ActiveDot = {
  index: number
  dataKey: string
}

/**
 * Counts the fonts of the page that finish loading, so the chart measures its
 * value axis again after each one. The width of the axis comes from its
 * labels, measured in the font of the page. A font loads when the page first
 * uses it, often after the chart first draws, and the labels are wider in the
 * loaded font than in the fallback font.
 */
function useFontLoads(): number {
  const [loads, setLoads] = useState(0)

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    const redraw = () => setLoads((count) => count + 1)
    document.fonts.addEventListener('loadingdone', redraw)
    return () => document.fonts.removeEventListener('loadingdone', redraw)
  }, [])

  return loads
}

/**
 * Draws one line for each category, against a shared x axis. It follows the
 * `LineChart` of Tremor: the same prop names, types, and defaults.
 *
 * The colour of a line is the chart token of the theme at the index of its
 * category. The chart has a height of `h-64`. Set a different height with
 * `className`.
 *
 * The lines draw from the start to the end when the chart enters. With
 * reduced motion they do not move.
 *
 * With `onValueChange` a click on a point or on a legend item selects it, and
 * the other lines dim. A second click, or a click on the plot, removes the
 * selection.
 */
function LineChart({
  data,
  index,
  categories,
  valueFormatter = defaultValueFormatter,
  xAxisLabel,
  yAxisLabel,
  showXAxis = true,
  showYAxis = true,
  showGridLines = true,
  showLegend = true,
  showTooltip = true,
  startEndOnly = false,
  intervalType = 'equidistantPreserveStart',
  autoMinValue = false,
  minValue,
  maxValue,
  allowDecimals = true,
  connectNulls = false,
  curveType = 'linear',
  onValueChange,
  pending = false,
  className,
  ...props
}: LineChartProps) {
  const [activeDot, setActiveDot] = useState<ActiveDot | undefined>(undefined)
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined)
  const config = useMemo(() => getChartConfig(categories), [categories])
  const legendPayload = useMemo(
    () =>
      categories.map((category, categoryIndex) => ({
        value: category,
        dataKey: category,
        color: getChartColor(categoryIndex),
      })),
    [categories]
  )
  const selectable = onValueChange !== undefined
  const reducedMotion = useReducedMotion()
  const fontLoads = useFontLoads()
  const yAxisDomain = getYAxisDomain(autoMinValue, minValue, maxValue)
  const yAxisWidth = useMemo(
    () => getYAxisWidth(data, categories, valueFormatter, [minValue ?? 0, maxValue ?? 'auto']),
    // `fontLoads` is not read: a change of it measures the labels again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, categories, valueFormatter, minValue, maxValue, fontLoads]
  )

  function clearSelection() {
    setActiveDot(undefined)
    setActiveCategory(undefined)
    onValueChange?.(null)
  }

  function selectDot(dot: ActiveDotProps) {
    const dataKey = String(dot.dataKey)
    if (activeDot?.index === dot.index && activeDot.dataKey === dataKey) {
      clearSelection()
      return
    }

    setActiveDot({ index: dot.index, dataKey })
    setActiveCategory(dataKey)
    onValueChange?.({
      eventType: 'dot',
      categoryClicked: dataKey,
      ...(dot.payload as Record<string, unknown>),
    })
  }

  function selectCategory(category: string) {
    if (activeCategory === category && activeDot === undefined) {
      clearSelection()
      return
    }

    setActiveDot(undefined)
    setActiveCategory(category)
    onValueChange?.({ eventType: 'category', categoryClicked: category })
  }

  const firstRow = data[0]
  const lastRow = data[data.length - 1]
  const variantClasses = getVariantClasses('cn-line-chart', {})

  return (
    <PendingRegion
      data-slot="line-chart"
      pending={pending}
      className={cn('flex h-64 w-full flex-col', className, variantClasses)}
      {...props}
    >
      {showLegend ? (
        <ChartLegendContent
          config={config}
          payload={legendPayload}
          {...(activeCategory !== undefined && { activeKey: activeCategory })}
          {...(selectable && { onItemClick: selectCategory })}
        />
      ) : null}
      <ChartContainer className="aspect-auto min-h-0 w-full flex-1">
        <RechartsLineChart
          accessibilityLayer
          data={data}
          margin={{
            top: 4,
            right: 4,
            bottom: xAxisLabel !== undefined ? 24 : 0,
            left: yAxisLabel !== undefined ? 16 : 0,
          }}
          onClick={() => {
            if (selectable && (activeDot !== undefined || activeCategory !== undefined)) {
              clearSelection()
            }
          }}
        >
          {showGridLines ? <CartesianGrid vertical={false} /> : null}
          <XAxis
            axisLine={false}
            dataKey={index}
            hide={!showXAxis}
            interval={startEndOnly ? 'preserveStartEnd' : intervalType}
            minTickGap={24}
            tickLine={false}
            tickMargin={8}
            {...(startEndOnly &&
              firstRow !== undefined &&
              lastRow !== undefined && {
                ticks: [firstRow[index] as string | number, lastRow[index] as string | number],
              })}
          >
            {xAxisLabel !== undefined ? (
              <Label
                className="fill-chart-label text-sm font-medium"
                offset={-20}
                position="insideBottom"
              >
                {xAxisLabel}
              </Label>
            ) : null}
          </XAxis>
          <YAxis
            allowDecimals={allowDecimals}
            axisLine={false}
            domain={yAxisDomain}
            hide={!showYAxis}
            tickFormatter={(value: number) => valueFormatter(value)}
            tickLine={false}
            width={yAxisWidth ?? 'auto'}
          >
            {yAxisLabel !== undefined ? (
              <Label
                angle={-90}
                className="fill-chart-label text-sm font-medium"
                offset={-12}
                position="insideLeft"
                style={{ textAnchor: 'middle' }}
              >
                {yAxisLabel}
              </Label>
            ) : null}
          </YAxis>
          {showTooltip ? (
            <ChartTooltip
              content={
                <ChartTooltipContent
                  config={config}
                  formatLabel={(label) => String(label)}
                  formatValue={(value) =>
                    typeof value === 'number' ? valueFormatter(value) : String(value)
                  }
                />
              }
              cursor={{ strokeDasharray: '3 3' }}
            />
          ) : null}
          {categories.map((category, categoryIndex) => {
            const color = getChartColor(categoryIndex)
            const dimmed = activeCategory !== undefined && activeCategory !== category

            return (
              <Line
                activeDot={(dot: ActiveDotProps) => (
                  <Dot
                    className={selectable ? 'cursor-pointer' : ''}
                    {...(dot.cx !== undefined && { cx: dot.cx })}
                    {...(dot.cy !== undefined && { cy: dot.cy })}
                    fill={color}
                    r={4}
                    stroke="var(--background)"
                    strokeWidth={2}
                    onClick={(_, event) => {
                      if (selectable) {
                        event.stopPropagation()
                        selectDot(dot)
                      }
                    }}
                  />
                )}
                connectNulls={connectNulls}
                dataKey={category}
                dot={(dot: DotItemDotProps) =>
                  activeDot?.index === dot.index && activeDot.dataKey === category ? (
                    <Dot
                      key={dot.index}
                      {...(dot.cx !== undefined && { cx: dot.cx })}
                      {...(dot.cy !== undefined && { cy: dot.cy })}
                      fill={color}
                      r={4}
                      stroke="var(--background)"
                      strokeWidth={2}
                    />
                  ) : (
                    <g key={dot.index} />
                  )
                }
                animationDuration={CHART_ANIMATION_DURATION}
                isAnimationActive={!reducedMotion}
                key={category}
                stroke={color}
                strokeOpacity={dimmed ? 0.3 : 1}
                strokeWidth={2}
                type={curveType}
              />
            )
          })}
        </RechartsLineChart>
      </ChartContainer>
    </PendingRegion>
  )
}

export type { LineChartProps, LineChartEventProps }
export { LineChart }
