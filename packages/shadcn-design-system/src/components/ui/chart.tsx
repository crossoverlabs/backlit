/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/restrict-template-expressions --
 * Recharts gives a tooltip and a legend an item whose payload is `any`, and
 * its name type includes a function. The values are read for text and for a
 * colour only, so the types stay as the library supplies them.
 */

import type React from 'react'
import * as RechartsPrimitive from 'recharts'
import type { DefaultLegendContentProps, TooltipContentProps, TooltipValueType } from 'recharts'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

const INITIAL_DIMENSION = { width: 320, height: 200 } as const

/**
 * What the tooltip and the legend know about each series, by its data key:
 * the label they draw, and the colour of its indicator.
 */
type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode
    color?: string
  }
>

/**
 * Reads the config entry of one payload item. The data key of the item names
 * the entry. When the payload has a string value under that key, the string
 * names the entry, as it does for the slices of a pie.
 */
function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string
): ChartConfig[string] | undefined {
  if (typeof payload !== 'object' || payload === null) {
    return undefined
  }

  const payloadPayload =
    'payload' in payload && typeof payload.payload === 'object' && payload.payload !== null
      ? payload.payload
      : undefined

  let configLabelKey: string = key

  if (key in payload && typeof payload[key as keyof typeof payload] === 'string') {
    configLabelKey = payload[key as keyof typeof payload]
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === 'string'
  ) {
    configLabelKey = payloadPayload[key as keyof typeof payloadPayload]
  }

  return configLabelKey in config ? config[configLabelKey] : config[key]
}

/**
 * The box that a Recharts chart draws in. It is a responsive container that
 * sets the default strokes and fills of Recharts to the tokens of the theme.
 *
 * `initialDimension` is the size before the container is measured, so a chart
 * draws where nothing measures it, for example in a test.
 *
 * When `pending` is true the chart dims, sets `aria-busy`, and stops pointer
 * events, as `PendingRegion` does. The dim starts after 200 ms and ends at
 * once.
 */
function ChartContainer({
  className,
  children,
  pending = false,
  initialDimension = INITIAL_DIMENSION,
  ...props
}: React.ComponentProps<'div'> & {
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children']
  pending?: boolean
  initialDimension?: {
    width: number
    height: number
  }
}) {
  const variantClasses = getVariantClasses('cn-chart', {})
  const classes = cn(
    "flex aspect-video justify-center text-xs text-chart-foreground transition-opacity duration-200 data-pending:pointer-events-none data-pending:opacity-60 data-pending:delay-200 motion-reduce:duration-0 [&_.recharts-cartesian-axis-tick_text]:fill-chart-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-chart-grid [&_.recharts-curve.recharts-tooltip-cursor]:stroke-chart-cursor [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-chart-grid [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-chart-grid [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
    // The ticks of the value axis are numbers, so their digits have one width.
    // They keep the font of the chart: the value axis measures its labels in
    // that font to set its width, and a wider font cuts off the labels.
    '[&_.recharts-yAxis_text]:tabular-nums',
    className,
    variantClasses
  )

  return (
    <div
      data-slot="chart"
      data-pending={pending ? '' : undefined}
      aria-busy={pending}
      className={classes}
      {...props}
    >
      <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
        {children}
      </RechartsPrimitive.ResponsiveContainer>
    </div>
  )
}

const ChartTooltip: typeof RechartsPrimitive.Tooltip = RechartsPrimitive.Tooltip

/**
 * The body of the tooltip. It is a card with the axis value as its title and
 * one row for each series: an indicator in the series colour, the label, and
 * the value. `formatValue` and `formatLabel` change the raw values into text.
 * Without them a number draws in the locale of the runtime.
 */
function ChartTooltipContent({
  config,
  active,
  payload,
  className,
  hideLabel = false,
  hideIndicator = false,
  label,
  formatLabel,
  formatValue,
  nameKey,
  labelKey,
}: React.ComponentProps<'div'> & {
  config: ChartConfig
  hideLabel?: boolean
  hideIndicator?: boolean
  nameKey?: string
  labelKey?: string
  formatLabel?: (label: unknown) => React.ReactNode
  formatValue?: (value: TooltipValueType, name: string) => React.ReactNode
} & Partial<
    Pick<TooltipContentProps<TooltipValueType, number | string>, 'active' | 'payload' | 'label'>
  >) {
  if (!active || !payload?.length) {
    return null
  }

  const [first] = payload
  const firstKey = `${labelKey ?? first?.dataKey ?? first?.name ?? 'value'}`
  const firstConfig = getPayloadConfigFromPayload(config, first, firstKey)
  const title = hideLabel
    ? null
    : formatLabel !== undefined
      ? formatLabel(label)
      : !labelKey && typeof label === 'string'
        ? (config[label]?.label ?? label)
        : firstConfig?.label

  const variantClasses = getVariantClasses('cn-chart-tooltip', {})
  const classes = cn(
    'grid min-w-32 items-start gap-1.5 rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg/5',
    className,
    variantClasses
  )

  return (
    <div data-slot="chart-tooltip" className={classes}>
      {title ? <div className="font-medium">{title}</div> : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item) => item.type !== 'none')
          .map((item) => {
            const key = `${nameKey ?? item.name ?? item.dataKey ?? 'value'}`
            const itemConfig = getPayloadConfigFromPayload(config, item, key)
            const indicatorColor = itemConfig?.color ?? item.payload?.fill ?? item.color

            return (
              <div className="flex w-full items-center gap-2" key={key}>
                {hideIndicator ? null : (
                  <div
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: indicatorColor }}
                  />
                )}
                <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                  <span className="text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                  {item.value !== undefined ? (
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {formatValue !== undefined
                        ? formatValue(item.value, key)
                        : typeof item.value === 'number'
                          ? item.value.toLocaleString()
                          : String(item.value)}
                    </span>
                  ) : null}
                </div>
              </div>
            )
          })}
      </div>
    </div>
  )
}

const ChartLegend: typeof RechartsPrimitive.Legend = RechartsPrimitive.Legend

/**
 * The body of the legend: one line marker and one label for each series, in
 * a row that is aligned to the end. It draws inside a Recharts `Legend`, which
 * gives the `payload`, or as plain markup with a `payload` from the caller.
 * Recharts centres its legend, so a chart that aligns the legend to the end
 * draws it as plain markup above the plot. `side` is the side of the plot that the legend
 * is on, and it decides where the gap goes.
 *
 * With `onItemClick` each item is a button, and a click gives the key of its
 * series. `activeKey` is the selected series. The other items dim.
 */
function ChartLegendContent({
  config,
  className,
  payload,
  side = 'top',
  nameKey,
  activeKey,
  onItemClick,
}: React.ComponentProps<'div'> & {
  config: ChartConfig
  nameKey?: string
  side?: 'top' | 'bottom'
  activeKey?: string
  onItemClick?: (key: string) => void
} & Pick<DefaultLegendContentProps, 'payload'>) {
  if (!payload?.length) {
    return null
  }

  const variantClasses = getVariantClasses('cn-chart-legend', {})
  const classes = cn(
    'flex flex-wrap items-center justify-end gap-x-1 gap-y-0.5 text-xs',
    side === 'top' ? 'pb-2' : 'pt-2',
    className,
    variantClasses
  )

  return (
    <div data-slot="chart-legend" className={classes}>
      {payload
        .filter((item) => item.type !== 'none')
        .map((item) => {
          const key = `${nameKey ?? item.dataKey ?? 'value'}`
          const itemConfig = getPayloadConfigFromPayload(config, item, key)

          const content = (
            <>
              <span
                className="h-[3px] w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: itemConfig?.color ?? item.color }}
              />
              <span className="truncate">{itemConfig?.label ?? item.value}</span>
            </>
          )
          const itemClasses = cn(
            'inline-flex items-center gap-1.5 rounded-sm px-2 py-1 whitespace-nowrap text-chart-foreground transition-colors',
            activeKey !== undefined && activeKey !== key && 'opacity-40'
          )

          if (onItemClick === undefined) {
            return (
              <div className={itemClasses} key={key}>
                {content}
              </div>
            )
          }

          return (
            <button
              type="button"
              aria-pressed={activeKey === key}
              className={cn(
                itemClasses,
                'cursor-pointer outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
              )}
              key={key}
              onClick={(event) => {
                event.stopPropagation()
                onItemClick(key)
              }}
            >
              {content}
            </button>
          )
        })}
    </div>
  )
}

export type { ChartConfig }
export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent }
