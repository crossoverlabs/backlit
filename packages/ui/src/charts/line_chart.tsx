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
import { CartesianGrid, Line, LineChart as RechartsLineChart, XAxis, YAxis } from 'recharts'
import type { LineChart, LineChartOptions } from '@backlit/contract'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@backlit/design-system'

import { useBacklit } from '../context.ts'
import { chartLinkOf, formatAxisValue, formatNumberValue, quantityOf } from './helpers.ts'

/** How many colours the chart family has in the theme. */
const COLOURS = 5

/** The options Tremor's `LineChart` defaults to, applied where the node is silent. */
const DEFAULTS: Required<LineChartOptions> = {
  showXAxis: true,
  showYAxis: true,
  showGridLines: true,
  showLegend: true,
  curveType: 'linear',
}

/**
 * Draws a `line` chart ([[0176]]): one point per row and one line per
 * series, in Tremor's look on Recharts ([[0175]]). The x axis draws the x
 * field's values through the field, and the y axis and the tooltip draw
 * the series through theirs, so a currency series reads as the currency
 * column beside it. Each series takes the chart colour of its index, which
 * the theme sets in CSS. A point whose series value is no quantity is a gap.
 * A point that leads somewhere navigates on click.
 *
 * The widget around it names it and bounds it.
 */
export function LineChart({ node }: { node: LineChart }): React.ReactElement {
  const { locale, timeZone: contextZone, navigate } = useBacklit()
  const { x, series } = node.fields
  const options = { ...DEFAULTS, ...node.options }
  const [first] = series
  const timeZone = contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const linked = node.targets !== undefined

  const config = useMemo<ChartConfig>(
    () =>
      Object.fromEntries(
        series.map((field, index) => [
          field.name,
          { label: field.label || field.name, color: `var(--chart-${(index % COLOURS) + 1})` },
        ])
      ),
    [series]
  )

  const data = useMemo(
    () =>
      node.data.map((row) => ({
        ...row,
        ...Object.fromEntries(series.map((field) => [field.name, quantityOf(row[field.name])])),
      })),
    [node.data, series]
  )

  if (data.length === 0 || first === undefined) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
  }

  return (
    <div data-slot="line-chart">
      <ChartContainer className="aspect-auto h-64 w-full">
        <RechartsLineChart
          accessibilityLayer
          className={linked ? 'cursor-pointer' : ''}
          data={data}
          margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
          onClick={(state) => {
            const index = Number(state.activeTooltipIndex)
            const row = Number.isInteger(index) ? node.data[index] : undefined
            const to = row === undefined ? undefined : chartLinkOf(node.targets, row)
            if (to !== undefined) {
              navigate(to)
            }
          }}
        >
          {options.showGridLines ? <CartesianGrid vertical={false} /> : null}
          <XAxis
            axisLine={false}
            dataKey={x.name}
            hide={!options.showXAxis}
            minTickGap={24}
            tickFormatter={(value) => formatAxisValue(x, value, locale, timeZone, 'tick')}
            tickLine={false}
            tickMargin={8}
          />
          <YAxis
            axisLine={false}
            hide={!options.showYAxis}
            tickFormatter={(value) => formatNumberValue(first, value, locale)}
            tickLine={false}
            width="auto"
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                config={config}
                formatLabel={(label) => formatAxisValue(x, label, locale, timeZone, 'title')}
                formatValue={(value, name) => {
                  const field = series.find((candidate) => candidate.name === name) ?? first
                  return formatNumberValue(field, value, locale)
                }}
              />
            }
            cursor={{ strokeDasharray: '3 3' }}
          />
          {options.showLegend ? (
            <ChartLegend
              align="right"
              content={<ChartLegendContent config={config} />}
              verticalAlign="top"
            />
          ) : null}
          {series.map((field, index) => (
            <Line
              activeDot={{ r: 4 }}
              dataKey={field.name}
              dot={false}
              isAnimationActive={false}
              key={field.name}
              stroke={`var(--chart-${(index % COLOURS) + 1})`}
              strokeWidth={2}
              type={options.curveType}
            />
          ))}
        </RechartsLineChart>
      </ChartContainer>
    </div>
  )
}
