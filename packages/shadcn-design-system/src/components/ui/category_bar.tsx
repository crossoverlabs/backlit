import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'
import { useMemo } from 'react'

import { type ChartConfig, ChartLegendContent, ChartTooltipContent } from './chart.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.tsx'
import { type ChartColor, getChartColor } from '../../lib/chart_utils.ts'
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
  /**
   * The series colour token of each segment, in the order of the values:
   * `3` is `--chart-3`. A segment without one takes the token at its index.
   */
  colors?: ChartColor[]
  /** Shows the running totals above the bar. */
  showLabels?: boolean
  /** Shows the legend below the bar. It needs `categories`. */
  showLegend?: boolean
  /**
   * Shows the name and the value of each category in a tooltip, on hover and
   * on focus of the bar. It needs `categories`. Use it where the bar has no
   * space for a legend, such as a table cell.
   */
  showTooltip?: boolean
  /** Marks the bar as stale while newer data loads. */
  pending?: boolean
}

/** The smallest share of the total that a segment must have to get a label. */
const LABEL_SHARE = 0.1

/** Gives the text of a label: an integer as it is, and other numbers with one decimal. */
function formatNumber(value: number): string {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1)
}

/** Gives the colour of a segment: its token in `colors`, or the chart token at its index. */
function getSegmentColor(index: number, colors: ChartColor[] | undefined): string {
  const color = colors?.[index]
  return color === undefined ? getChartColor(index) : `var(--chart-${color})`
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
 * The colour of a segment is the chart token in `colors` at its index, or
 * the chart token of the theme at its index. A value of zero has no segment.
 * A segment grows to its width when it enters, and with reduced motion it
 * does not move.
 *
 * `categories`, `legendLayout`, `valueFormatter`, `showLegend`, and
 * `showTooltip` are not props of Tremor. With `categories` the bar has a
 * legend below it, with the name and the value of each category, and the
 * names and the values are its accessible name. `legendLayout` selects a
 * list of rows or one row. A name is not below its segment, because a small
 * segment has no space for it. `showTooltip` shows the same names and values
 * on hover and on focus, for a bar with no legend. Without `categories`, give
 * the bar an `aria-label`.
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
  colors,
  showLabels = true,
  showLegend = true,
  showTooltip = false,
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
          color: getSegmentColor(index, colors),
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
      color: getSegmentColor(index, colors),
    }))
    // The tooltip puts the value in its own column, so its labels are the names only.
    const tooltipConfig: ChartConfig = Object.fromEntries(
      categories.map((category, index) => [
        category,
        { label: category, color: getSegmentColor(index, colors) },
      ])
    )
    const tooltip = categories.map((category, index) => ({
      name: category,
      dataKey: category,
      graphicalItemId: category,
      value: values[index] ?? 0,
      color: getSegmentColor(index, colors),
    }))
    const name = categories
      .map((category, index) => `${category}: ${valueFormatter(values[index] ?? 0)}`)
      .join(', ')

    return { config, payload, tooltipConfig, tooltip, name }
  }, [categories, values, valueFormatter, colors])
  const label = ariaLabel ?? legend?.name
  const markerValue = marker === undefined ? undefined : Math.min(Math.max(marker.value, 0), total)
  const markerLeft = markerValue === undefined || total === 0 ? 0 : (markerValue / total) * 100
  const markerColor =
    markerValue === undefined
      ? undefined
      : getSegmentColor(getSegmentIndex(markerValue, values), colors)

  const variantClasses = getVariantClasses('cn-category-bar', {})
  const classes = cn(
    'w-full transition-opacity duration-200 data-pending:pointer-events-none data-pending:opacity-60 data-pending:delay-200 motion-reduce:duration-0',
    className,
    variantClasses
  )
  const markerClasses =
    'mx-auto block h-4 w-1 rounded-full ring-2 ring-background outline-none focus-visible:ring-ring'

  // The name is on the segments and not on the root, because the marker is a button
  // and an image hides its children from a screen reader.
  const segments = (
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
                'backgroundColor': getSegmentColor(index, colors),
              } as React.CSSProperties
            }
          />
        ) : null
      )}
    </div>
  )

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
        {showTooltip && legend !== undefined ? (
          <TooltipPrimitive.Root>
            <TooltipPrimitive.Trigger
              // The bar is 8px high, so the target reaches 8px above and below it.
              render={
                <div
                  tabIndex={0}
                  className="relative flex h-full flex-1 cursor-default rounded-full outline-none before:absolute before:inset-x-0 before:-inset-y-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              }
            >
              {segments}
            </TooltipPrimitive.Trigger>
            <TooltipPrimitive.Portal>
              <TooltipPrimitive.Positioner side="top" sideOffset={8} className="isolate z-50">
                <TooltipPrimitive.Popup
                  data-slot="category-bar-tooltip"
                  className="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
                >
                  <ChartTooltipContent
                    active
                    hideLabel
                    config={legend.tooltipConfig}
                    payload={legend.tooltip}
                    formatValue={(value) => valueFormatter(Number(value))}
                  />
                </TooltipPrimitive.Popup>
              </TooltipPrimitive.Positioner>
            </TooltipPrimitive.Portal>
          </TooltipPrimitive.Root>
        ) : (
          segments
        )}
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
      {legend !== undefined && showLegend ? (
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
