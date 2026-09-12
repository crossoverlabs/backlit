/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * Chart from shadcn/ui (https://ui.shadcn.com/docs/components/chart), the
 * wrapper over Recharts that coss ui does not ship ([[0175]]). Copied per the
 * copy-paste model and restyled on the coss tokens: the tooltip is the
 * popover, the legend is a row of dots and labels, and the ticks and grid
 * take the muted and border colours.
 *
 * Two parts of the original are not kept. The context that carried the
 * series config to the tooltip and the legend is a prop on each, since the
 * chart that draws them passes their formatters the same way. The `<style>`
 * block that wrote colours per theme is gone, since every colour is a theme
 * token ([[0173]]).
 */

'use client'

import type React from 'react'
import * as RechartsPrimitive from 'recharts'
import type { DefaultLegendContentProps, TooltipContentProps, TooltipValueType } from 'recharts'
import { cn } from '../../lib/utils.ts'

const INITIAL_DIMENSION = { width: 320, height: 200 } as const

/**
 * What the tooltip and the legend know about each series, keyed by its data
 * key: the label they draw, and the colour of its indicator.
 */
export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode
    color?: string
  }
>

/**
 * Reads the config entry of one payload item. The item's data key names
 * the entry; a payload whose value under that key is a string names it
 * instead, the way a pie names its slices.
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
    configLabelKey = payload[key as keyof typeof payload] as string
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === 'string'
  ) {
    configLabelKey = payloadPayload[key as keyof typeof payloadPayload] as string
  }

  return configLabelKey in config ? config[configLabelKey] : config[key]
}

/**
 * The box a chart draws in: a responsive container with the tokens the
 * Recharts defaults are mapped onto. `initialDimension` is the size before
 * the container is measured, so a chart draws where nothing measures it.
 */
export function ChartContainer({
  className,
  children,
  initialDimension = INITIAL_DIMENSION,
  ...props
}: React.ComponentProps<'div'> & {
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children']
  initialDimension?: {
    width: number
    height: number
  }
}): React.ReactElement {
  return (
    <div
      className={cn(
        "flex aspect-video justify-center text-muted-foreground text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
        className
      )}
      data-slot="chart"
      {...props}
    >
      <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
        {children}
      </RechartsPrimitive.ResponsiveContainer>
    </div>
  )
}

export const ChartTooltip: typeof RechartsPrimitive.Tooltip = RechartsPrimitive.Tooltip

/**
 * The body of the tooltip: a popover card with the axis value as its title
 * and one row per series, an indicator in the series colour, its label,
 * and its value. `formatValue` and `formatLabel` turn the raw values into
 * text; without them a number draws in the runtime locale.
 */
export function ChartTooltipContent({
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
  >): React.ReactElement | null {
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

  return (
    <div
      className={cn(
        'grid min-w-32 items-start gap-1.5 rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground text-xs shadow-lg/5',
        className
      )}
      data-slot="chart-tooltip"
    >
      {title ? <div className="font-medium">{title}</div> : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item) => item.type !== 'none')
          .map((item, index) => {
            const key = `${nameKey ?? item.name ?? item.dataKey ?? 'value'}`
            const itemConfig = getPayloadConfigFromPayload(config, item, key)
            const indicatorColor = itemConfig?.color ?? item.payload?.fill ?? item.color

            return (
              <div className="flex w-full items-center gap-2" key={index}>
                {hideIndicator ? null : (
                  <div
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: indicatorColor }}
                  />
                )}
                <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                  <span className="text-muted-foreground">{itemConfig?.label ?? item.name}</span>
                  {item.value !== undefined && item.value !== null ? (
                    <span className="font-medium text-foreground tabular-nums">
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

export const ChartLegend: typeof RechartsPrimitive.Legend = RechartsPrimitive.Legend

/**
 * The body of the legend: one dot and one label per series, in a row at
 * the end of the line, the way Tremor draws it.
 */
export function ChartLegendContent({
  config,
  className,
  payload,
  verticalAlign = 'top',
  nameKey,
}: React.ComponentProps<'div'> & {
  config: ChartConfig
  nameKey?: string
} & Pick<DefaultLegendContentProps, 'payload' | 'verticalAlign'>): React.ReactElement | null {
  if (!payload?.length) {
    return null
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-x-4 gap-y-1',
        verticalAlign === 'top' ? 'pb-3' : 'pt-3',
        className
      )}
      data-slot="chart-legend"
    >
      {payload
        .filter((item) => item.type !== 'none')
        .map((item, index) => {
          const key = `${nameKey ?? item.dataKey ?? 'value'}`
          const itemConfig = getPayloadConfigFromPayload(config, item, key)

          return (
            <div className="flex items-center gap-1.5 text-muted-foreground" key={index}>
              <div
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: itemConfig?.color ?? item.color }}
              />
              {itemConfig?.label ?? item.value}
            </div>
          )
        })}
    </div>
  )
}
