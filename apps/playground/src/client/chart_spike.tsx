import { useMemo, useState } from 'react'
import { scaleUtc } from 'd3-scale'
import { areaY, defineChart, lineY } from '@tanstack/charts'
import { ruleX } from '@tanstack/charts/rule'
import { text } from '@tanstack/charts/text'
import { tooltip } from '@tanstack/charts/tooltip'
import { Chart } from '@tanstack/charts/react/tooltip'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import type { ChartPoint } from '@tanstack/charts'

import {
  Card,
  CardDescription,
  CardHeader,
  CardPanel,
  CardTitle,
  ToggleGroup,
  ToggleGroupItem,
} from '@backlit/design-system'

/*
 * The chart spike: does TanStack Charts 0.18.0 give Backlit what the chart
 * family needs, on the library's own API and not on a wrapper?
 *
 * 1. A legend outside the SVG, drawn with design system components, that
 *    toggles a series on click and highlights it on hover.
 * 2. A time axis and a currency axis formatted through Intl, the way a
 *    field would format them.
 * 3. A tooltip whose body is React, styled through the theme tokens.
 * 4. A marker: a rule at a date with a label.
 * 5. Theme tokens through CSS variables, in light and dark.
 * 6. A click on a point that reaches the host.
 */

type Series = 'SolarPanels' | 'Inverters'

/** One observation: long format, one row per series and month. */
type Row = {
  month: Date
  series: Series
  value: number
}

const SERIES: readonly Series[] = ['SolarPanels', 'Inverters']

const SOLAR = [2890, 2756, 3322, 3470, 3475, 3129, 3490, 2903, 2643, 2837, 2954, 3239]
const INVERTERS = [2338, 2103, 2194, 2108, 1812, 1726, 1982, 2012, 2342, 2473, 3848, 3736]

const ROWS: readonly Row[] = SOLAR.flatMap((value, index) => [
  { month: new Date(Date.UTC(2023, index, 1)), series: 'SolarPanels' as const, value },
  {
    month: new Date(Date.UTC(2023, index, 1)),
    series: 'Inverters' as const,
    value: INVERTERS[index]!,
  },
])

const MARKERS = [{ at: new Date(Date.UTC(2023, 8, 1)), label: 'Price change' }]

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' })
const monthLong = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })

/** The colour of a series: the theme's chart tokens, by index. */
function colorOf(series: Series): string {
  return `var(--chart-${SERIES.indexOf(series) + 1})`
}

/**
 * The marks share one definition, so a focused point's datum is a series
 * row or a marker. Only the series rows carry a value to show.
 */
function isRow(datum: unknown): datum is Row {
  return typeof datum === 'object' && datum !== null && 'series' in datum
}

/** The tooltip body: React, one row per series at the focused month. */
function TooltipBody({ points }: { points: readonly ChartPoint<unknown, Date, number>[] }) {
  const rows = points.filter((point): point is ChartPoint<Row, Date, number> =>
    isRow(point.datum)
  )
  const [first] = rows
  if (first === undefined) {
    return null
  }

  return (
    <div className="flex min-w-40 flex-col gap-1.5 text-xs">
      <span className="font-medium text-muted-foreground">{monthLong.format(first.xValue)}</span>
      {rows.map((point) => (
        <div key={point.key} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ background: point.color }}
            />
            {point.datum.series}
          </span>
          <span className="font-medium tabular-nums">{money.format(point.yValue)}</span>
        </div>
      ))}
    </div>
  )
}

export function ChartSpike() {
  const [visible, setVisible] = useState<readonly Series[]>(SERIES)
  const [highlighted, setHighlighted] = useState<Series | null>(null)
  const [selected, setSelected] = useState<Row | null>(null)

  const definition = useMemo(() => {
    const rows = ROWS.filter((row) => visible.includes(row.series))
    const top = Math.max(...rows.map((row) => row.value), 0) * 1.08
    const dimmed = (series: Series) => highlighted !== null && series !== highlighted

    return defineChart({
      marks: [
        areaY(rows, {
          x: 'month',
          y: 'value',
          y1: 0,
          z: 'series',
          fill: (row) => `url(#fill-${row.series})`,
          fillOpacity: 1,
          states: [
            {
              when: ({ datum }) => dimmed(datum.series),
              style: { opacity: 0.15 },
            },
          ],
        }),
        lineY(rows, {
          x: 'month',
          y: 'value',
          z: 'series',
          strokeWidth: 2,
          states: [
            {
              when: ({ datum }) => dimmed(datum.series),
              style: { opacity: 0.25 },
            },
          ],
        }),
        ruleX(MARKERS, {
          x: 'at',
          stroke: 'var(--muted-foreground)',
          strokeDasharray: '4 4',
          strokeOpacity: 0.7,
        }),
        text(MARKERS, {
          x: 'at',
          y: () => top,
          text: 'label',
          anchor: 'start',
          dx: 6,
          fontSize: 12,
          fill: 'var(--muted-foreground)',
        }),
      ],
      scales: {
        x: {
          scale: scaleUtc,
          axis: {
            line: false,
            ticks: { count: 6, format: (value: Date) => monthYear.format(value) },
          },
        },
        y: {
          scale: scaleLinear,
          nice: true,
          grid: true,
          axis: {
            line: false,
            ticks: { count: 5, format: (value: number) => money.format(value) },
          },
        },
      },
      color: {
        domain: SERIES,
        range: SERIES.map(colorOf),
      },
      gradients: SERIES.map((series) => ({
        id: `fill-${series}`,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 1,
        stops: [
          { offset: 0, color: colorOf(series), opacity: 0.35 },
          { offset: 1, color: colorOf(series), opacity: 0 },
        ],
      })),
      theme: {
        foreground: 'var(--foreground)',
        muted: 'var(--muted-foreground)',
        grid: 'var(--border)',
      },
      focus: 'group-x',
      tooltip: { use: tooltip, placement: 'auto' },
    })
  }, [visible, highlighted])

  return (
    <div className="flex flex-col gap-4 p-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <CardTitle>Revenue by product</CardTitle>
            <CardDescription>Twelve months, two series, one marker.</CardDescription>
          </div>

          <ToggleGroup
            multiple
            value={visible}
            onValueChange={(next) => setVisible(next as Series[])}
            aria-label="Series"
          >
            {SERIES.map((series) => (
              <ToggleGroupItem
                key={series}
                value={series}
                onMouseEnter={() => setHighlighted(series)}
                onMouseLeave={() => setHighlighted(null)}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{
                    background: colorOf(series),
                    opacity: visible.includes(series) ? 1 : 0.3,
                  }}
                />
                {series}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardHeader>

        <CardPanel>
          <Chart
            definition={definition}
            height={320}
            ariaLabel="Revenue by product"
            className="text-foreground"
            renderTooltipBody={({ points }) => <TooltipBody points={points} />}
            onSelect={(point) =>
              setSelected(point !== null && isRow(point.datum) ? point.datum : null)
            }
          />
        </CardPanel>
      </Card>

      <p className="text-muted-foreground text-sm">
        {selected === null
          ? 'Click a point to select it.'
          : `Selected ${selected.series}, ${monthLong.format(selected.month)}: ${money.format(selected.value)}.`}
      </p>
    </div>
  )
}
