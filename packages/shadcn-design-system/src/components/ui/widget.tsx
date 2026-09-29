import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.tsx'

/**
 * One metric: a label, a value, the change from an earlier period, and a
 * chart of its trend. It follows the metric cards of Shopify Analytics: the
 * numbers stay small, so a page with many metrics stays calm.
 *
 * The parts:
 *
 * - `WidgetLabel`: the name of the metric. With a `description`, the label
 *   has a dotted underline and shows the description in a tooltip.
 * - `WidgetMeasure`: the row with the value, the change and a spark chart.
 * - `WidgetValue`: the value.
 * - `WidgetChange`: the change, as coloured text. The `tone` tells if the
 *   change is good or bad, because a rise is bad for some metrics, such as
 *   failed jobs.
 * - `WidgetChart`: a full chart below the measure.
 * - `WidgetFootnote`: a line of context at the end.
 *
 * A widget has two sizes, and its parts decide the size:
 *
 * - A metric: a spark chart in the measure row, at the end. The value is
 *   15px.
 * - A chart: a `WidgetChart` below the measure. The value is 20px, because
 *   the chart gives the widget more room.
 *
 * The widget draws no surface. Put each widget in a `Card`, and put the cards
 * in a `Grid`.
 */
function Widget({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-widget', {})
  const classes = cn('flex min-w-0 flex-col gap-1.5', className, variantClasses)

  return <div data-slot="widget" className={classes} {...props} />
}

function WidgetLabel({
  className,
  description,
  children,
  ...props
}: React.ComponentProps<'span'> & { description?: React.ReactNode }) {
  const variantClasses = getVariantClasses('cn-widget-label', {})
  const classes = cn(
    'min-w-0 truncate text-[13px] leading-5 font-semibold text-foreground',
    className,
    variantClasses
  )

  if (description === undefined || description === null) {
    return (
      <span data-slot="widget-label" className={classes} {...props}>
        {children}
      </span>
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={<span data-slot="widget-label" {...props} />}
        className={cn(
          'w-fit max-w-full cursor-help underline decoration-muted-foreground/50 decoration-dotted underline-offset-4',
          classes
        )}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{description}</TooltipContent>
    </Tooltip>
  )
}

/*
 * A row breaks where the base widths of its items do not fit, before an item
 * shrinks. So the spark chart has a base width of 40px and grows to 64px,
 * and the row keeps one line in a narrow card.
 */
function WidgetMeasure({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-widget-measure', {})
  const classes = cn(
    'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [&>[data-slot=spark-area-chart]]:ms-auto [&>[data-slot=spark-area-chart]]:h-6 [&>[data-slot=spark-area-chart]]:w-auto [&>[data-slot=spark-area-chart]]:max-w-16 [&>[data-slot=spark-area-chart]]:grow [&>[data-slot=spark-area-chart]]:basis-10',
    className,
    variantClasses
  )

  return <div data-slot="widget-measure" className={classes} {...props} />
}

function WidgetValue({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-widget-value', {})
  const classes = cn(
    'text-[15px] leading-6 font-semibold text-foreground tabular-nums',
    '[[data-slot=widget]:has(>[data-slot=widget-chart])_&]:text-xl [[data-slot=widget]:has(>[data-slot=widget-chart])_&]:leading-7',
    className,
    variantClasses
  )

  return <span data-slot="widget-value" className={classes} {...props} />
}

const changeTones = {
  good: 'text-success-foreground',
  bad: 'text-destructive',
  neutral: 'text-muted-foreground',
}

function WidgetChange({
  className,
  tone = 'neutral',
  ...props
}: React.ComponentProps<'span'> & { tone?: keyof typeof changeTones }) {
  const variantClasses = getVariantClasses('cn-widget-change', { tone })
  const classes = cn(
    'text-xs font-medium whitespace-nowrap tabular-nums',
    changeTones[tone],
    className,
    variantClasses
  )

  return <span data-slot="widget-change" data-tone={tone} className={classes} {...props} />
}

function WidgetChart({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-widget-chart', {})
  const classes = cn('mt-2.5 min-w-0', className, variantClasses)

  return <div data-slot="widget-chart" className={classes} {...props} />
}

function WidgetFootnote({ className, ...props }: React.ComponentProps<'p'>) {
  const variantClasses = getVariantClasses('cn-widget-footnote', {})
  const classes = cn('text-xs text-muted-foreground', className, variantClasses)

  return <p data-slot="widget-footnote" className={classes} {...props} />
}

export {
  Widget,
  WidgetChange,
  WidgetChart,
  WidgetFootnote,
  WidgetLabel,
  WidgetMeasure,
  WidgetValue,
}
