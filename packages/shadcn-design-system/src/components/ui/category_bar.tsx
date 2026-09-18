import { useMemo } from 'react'

import { type ChartConfig, ChartLegendContent } from './chart.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.tsx'
import { getChartColor } from '../../lib/chart_utils.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type CategoryBarProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** The value of each category, in the order of the segments. */
  values: number[]
  /**
   * The name of each category, in the order of the values. With it the bar
   * has a legend below it, with the name and the value of each category.
   */
  categories?: string[]
  /**
   * How the legend draws. `vertical` is one row for each category, with the
   * name at the start and the value at the end. `horizontal` is one row for
   * all categories, aligned to the end.
   */
  legendLayout?: 'vertical' | 'horizontal'
  /** Changes a value into the text of a label and of a legend item. */
  valueFormatter?: (value: number) => string
  /** A position on the bar, in the unit of the values. `tooltip` is the text that it shows. */
  marker?: { value: number; tooltip?: string }
  /** Shows the running totals above the bar. */
  showLabels?: boolean
  /** Marks the bar as stale while newer data loads. */
  pending?: boolean
}

/** The smallest share of the total that a segment must have to get a label. */
const LABEL_SHARE = 0.1

/** Gives the text of a label: an integer as it is, and other numbers with one decimal. */
function formatNumber(value: number): string {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1)
}

/** Gives the index of the segment that contains a position on the bar. */
function getSegmentIndex(position: number, values: number[]): number {
  let runningTotal = 0
  for (const [index, value] of values.entries()) {
    runningTotal += value
    if (value > 0 && runningTotal >= position) {
      return index
    }
  }

  return Math.max(values.length - 1, 0)
}

/**
 * Gives the label of each segment: its width in percent, and the running
 * total at its end as text. A label that is too near to the start, to the
 * end, or to the label before it has no text.
 */
function getLabels(
  values: number[],
  total: number,
  valueFormatter: (value: number) => string
): { width: number; text?: string }[] {
  let runningTotal = 0
  let hiddenTotal = 0

  return values.map((value) => {
    runningTotal += value
    const showLabel =
      (value >= LABEL_SHARE * total || hiddenTotal >= (LABEL_SHARE - 0.01) * total) &&
      runningTotal >= LABEL_SHARE * total &&
      runningTotal < (1 - LABEL_SHARE) * total
    hiddenTotal = showLabel ? 0 : hiddenTotal + value

    return {
      width: total === 0 ? 0 : (value / total) * 100,
      ...(showLabel && { text: valueFormatter(runningTotal) }),
    }
  })
}

/**
 * The scale above the bar: zero at the start, the total at the end, and the
 * running total at the end of each segment.
 */
function CategoryBarLabels({
  values,
  total,
  valueFormatter,
}: {
  values: number[]
  total: number
  valueFormatter: (value: number) => string
}) {
  const labels = useMemo(
    () => getLabels(values, total, valueFormatter),
    [values, total, valueFormatter]
  )

  return (
    <div
      data-slot="category-bar-labels"
      className="relative mb-2 flex h-5 w-full font-mono text-sm font-medium text-chart-foreground tabular-nums"
    >
      <span className="absolute bottom-0 left-0">0</span>
      {labels.map((label, index) => (
        <div
          className="flex items-center justify-end"
          // eslint-disable-next-line @eslint-react/no-array-index-key -- The segments have no identity other than their position.
          key={index}
          style={{ width: `${label.width}%` }}
        >
          {label.text !== undefined ? <span className="translate-x-1/2">{label.text}</span> : null}
        </div>
      ))}
      <span className="absolute right-0 bottom-0">{valueFormatter(total)}</span>
    </div>
  )
}

/**
 * Draws one bar that is divided into a segment for each value. The width of a
 * segment is the share of its value in the total. It follows the
 * `CategoryBar` of Tremor: the same prop names, types, and defaults.
 *
 * The colour of a segment is the chart token of the theme at its index. A
 * value of zero has no segment. A segment grows to its width when it enters,
 * and with reduced motion it does not move.
 *
 * `categories`, `legendLayout`, and `valueFormatter` are not props of Tremor.
 * With `categories` the bar has a legend below it, with the name and the
 * value of each category, and the names and the values are its accessible
 * name. `legendLayout` selects a list of rows or one row. A name
 * is not below its segment, because a small segment has no space for it.
 * Without `categories`, give the bar an `aria-label`.
 *
 * `marker` draws a line at a position on the bar, in the colour of the
 * segment that contains it. With a `tooltip` the marker is a button that
 * shows the text on hover and on focus.
 */
function CategoryBar({
  values,
  categories,
  legendLayout = 'vertical',
  valueFormatter = formatNumber,
  marker,
  showLabels = true,
  pending = false,
  className,
  'aria-label': ariaLabel,
  ...props
}: CategoryBarProps) {
  const total = useMemo(() => values.reduce((sum, value) => sum + value, 0), [values])
  const legend = useMemo(() => {
    if (categories === undefined) {
      return undefined
    }

    const config: ChartConfig = Object.fromEntries(
      categories.map((category, index) => [
        category,
        {
          color: getChartColor(index),
          label: (
            <span className="inline-flex gap-1.5">
              {category}
              <span className="font-mono font-medium text-foreground tabular-nums">
                {valueFormatter(values[index] ?? 0)}
              </span>
            </span>
          ),
        },
      ])
    )
    const payload = categories.map((category, index) => ({
      value: category,
      dataKey: category,
      color: getChartColor(index),
    }))
    const name = categories
      .map((category, index) => `${category}: ${valueFormatter(values[index] ?? 0)}`)
      .join(', ')

    return { config, payload, name }
  }, [categories, values, valueFormatter])
  const label = ariaLabel ?? legend?.name
  const markerValue = marker === undefined ? undefined : Math.min(Math.max(marker.value, 0), total)
  const markerLeft = markerValue === undefined || total === 0 ? 0 : (markerValue / total) * 100
  const markerColor =
    markerValue === undefined ? undefined : getChartColor(getSegmentIndex(markerValue, values))

  const variantClasses = getVariantClasses('cn-category-bar', {})
  const classes = cn(
    'w-full transition-opacity duration-200 data-pending:pointer-events-none data-pending:opacity-60 data-pending:delay-200 motion-reduce:duration-0',
    className,
    variantClasses
  )
  const markerClasses =
    'mx-auto block h-4 w-1 rounded-full ring-2 ring-background outline-none focus-visible:ring-ring'

  return (
    <div
      data-slot="category-bar"
      data-pending={pending ? '' : undefined}
      aria-busy={pending}
      className={classes}
      {...props}
    >
      {showLabels ? (
        <CategoryBarLabels values={values} total={total} valueFormatter={valueFormatter} />
      ) : null}
      <div className="relative flex h-2 w-full items-center">
        {/* The name is on the segments and not on the root, because the marker is a button
            and an image hides its children from a screen reader. */}
        <div
          role="img"
          aria-label={label}
          className="flex h-full flex-1 items-center gap-0.5 overflow-hidden rounded-full bg-muted"
        >
          {values.map((value, index) =>
            value > 0 && total > 0 ? (
              <div
                data-slot="category-bar-segment"
                // The width is a custom property, because an inline `width` has priority
                // over the starting style, and the segment then does not grow.
                className="h-full w-(--segment-width) transition-[width] duration-500 ease-out motion-reduce:transition-none starting:w-0"
                // eslint-disable-next-line @eslint-react/no-array-index-key -- The segments have no identity other than their position.
                key={index}
                style={
                  {
                    '--segment-width': `${(value / total) * 100}%`,
                    'backgroundColor': getChartColor(index),
                  } as React.CSSProperties
                }
              />
            ) : null
          )}
        </div>
        {marker !== undefined ? (
          <div
            data-slot="category-bar-marker"
            className="absolute w-2 -translate-x-1/2 transition-[left] duration-300 ease-in-out motion-reduce:transition-none"
            style={{ left: `${markerLeft}%` }}
          >
            {marker.tooltip !== undefined ? (
              <Tooltip>
                <TooltipTrigger
                  aria-label={marker.tooltip}
                  className={cn(markerClasses, 'cursor-default')}
                  style={{ backgroundColor: markerColor }}
                />
                <TooltipContent>{marker.tooltip}</TooltipContent>
              </Tooltip>
            ) : (
              <span className={markerClasses} style={{ backgroundColor: markerColor }} />
            )}
          </div>
        ) : null}
      </div>
      {legend !== undefined ? (
        // The accessible name of the bar has the same names and values.
        <div aria-hidden="true" data-slot="category-bar-legend" data-layout={legendLayout}>
          {legendLayout === 'horizontal' ? (
            <ChartLegendContent config={legend.config} payload={legend.payload} side="bottom" />
          ) : (
            <ul className="flex flex-col gap-1 pt-3 text-sm">
              {legend.payload.map((item, index) => (
                <li className="flex items-center justify-between gap-4" key={item.dataKey}>
                  <span className="flex min-w-0 items-center gap-2 text-chart-foreground">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.value}</span>
                  </span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {valueFormatter(values[index] ?? 0)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}

export type { CategoryBarProps }
export { CategoryBar }
