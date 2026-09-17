/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Temporary. The chart parts live here so that the renderer can leave the
 * coss design system, which is deleted after the migration. The design
 * system has no chart yet, and it gets one with the Recharts work. When it
 * does, this file goes and the chart imports it instead.
 *
 * The code is the one the coss package held, moved as it was. It is not a
 * new design, because a design made now would be thrown away.
 */

/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/restrict-template-expressions --
 * Recharts gives a tooltip and a legend an item whose payload is `any`, and
 * its name type includes a function. The values are read for text and for a
 * colour only. This file is replaced by the design system's chart, so the
 * types are left as the library supplies them.
 */

import type React from 'react'
import * as RechartsPrimitive from 'recharts'
import type { DefaultLegendContentProps, TooltipContentProps, TooltipValueType } from 'recharts'
import { cn } from '@backlit/shadcn-design-system'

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
 * Reads the config entry of one payload item. The item's data key names the
 * entry; a payload whose value under that key is a string names it instead,
 * the way a pie names its slices.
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
        "flex aspect-video justify-center text-xs text-muted-foreground [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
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
 * and one row for each series, an indicator in the series colour, its label,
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
        'grid min-w-32 items-start gap-1.5 rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg/5',
        className
      )}
      data-slot="chart-tooltip"
    >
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
 * The body of the legend: one dot and one label for each series, in a row at
 * the end of the line.
 */
export function ChartLegendContent({
  config,
  className,
  payload,
  side = 'top',
  nameKey,
}: React.ComponentProps<'div'> & {
  config: ChartConfig
  nameKey?: string
  /** Which side of the plot the legend sits on, which decides where its gap goes. */
  side?: 'top' | 'bottom'
} & Pick<DefaultLegendContentProps, 'payload'>): React.ReactElement | null {
  if (!payload?.length) {
    return null
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-x-4 gap-y-1',
        side === 'top' ? 'pb-3' : 'pt-3',
        className
      )}
      data-slot="chart-legend"
    >
      {payload
        .filter((item) => item.type !== 'none')
        .map((item) => {
          const key = `${nameKey ?? item.dataKey ?? 'value'}`
          const itemConfig = getPayloadConfigFromPayload(config, item, key)

          return (
            <div className="flex items-center gap-1.5 text-muted-foreground" key={key}>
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
