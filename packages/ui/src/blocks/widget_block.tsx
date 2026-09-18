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
import { Badge, PendingRegion } from '@backlit/shadcn-design-system'
import type { Stat, Tone, WidgetNode } from '@backlit/contract'

import { useBacklit, usePending } from '../context.ts'
import type { ChartComponent } from '../types.ts'
import { FieldValue } from '../primitives/field_value.tsx'
import { formatOptionsOf } from '../primitives/number_display.tsx'

/**
 * Maps the meaning a stat or a footnote declares — success, danger and so
 * on — to the theme's text colour for it. A line declaring none reads as
 * the muted colour, plain standing rather than good or bad news.
 */
const TONE_TEXT = {
  neutral: 'text-muted-foreground',
  info: 'text-info-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  danger: 'text-destructive-foreground',
} as const satisfies Record<Tone, string>

/**
 * Maps the meaning a stat declares to the badge style its change shows in.
 * A stat declaring none reads as plain standing rather than good or bad news.
 */
const TONE_VARIANT = {
  neutral: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
} as const satisfies Record<Tone, string>

/**
 * The change from the prior, as the stat's `delta` asks for it ([[0172]]):
 * the difference through the field, or the percent of the prior. A prior of
 * zero has no percent, so the stat draws no change for it. The renderer reads
 * `delta` and never infers the form from the field.
 */
function changeOf(stat: Stat, locale: string | undefined): string | undefined {
  if (stat.prior === undefined) {
    return undefined
  }

  if (stat.delta === 'percent') {
    if (stat.prior === 0) {
      return undefined
    }

    return new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    }).format((stat.value - stat.prior) / stat.prior)
  }

  const currency = stat.field.format === 'currency' ? stat.field.currency : undefined
  return new Intl.NumberFormat(locale, {
    ...formatOptionsOf(stat.field, currency),
    signDisplay: 'exceptZero',
  }).format(stat.value - stat.prior)
}

/**
 * Draws the stat of a widget: the value through the number primitive with
 * the stat's field, the change beside it as a badge with an arrow for its
 * direction, and the description under it in the tone. The tone colours the
 * badge and the description; the value itself stays the foreground.
 */
function WidgetStat({ stat }: { stat: Stat }): React.ReactElement {
  const { icons, locale } = useBacklit()
  const change = useMemo(() => changeOf(stat, locale), [stat, locale])
  const tone = stat.tone ?? 'neutral'
  const DescriptionIcon = stat.descriptionIcon ? icons[stat.descriptionIcon] : undefined
  const direction = stat.prior === undefined ? 0 : Math.sign(stat.value - stat.prior)
  const ChangeIcon =
    direction > 0 ? icons['trending-up'] : direction < 0 ? icons['trending-down'] : undefined

  return (
    <div className="flex flex-col gap-2" data-slot="widget-stat">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono font-semibold text-2xl text-foreground tabular-nums tracking-tight">
          <FieldValue field={stat.field} role="display" value={stat.value} />
        </span>
        {change !== undefined ? (
          <Badge className="font-mono" variant={TONE_VARIANT[tone]} data-slot="widget-change">
            {ChangeIcon ? <ChangeIcon /> : null}
            {change}
          </Badge>
        ) : null}
      </div>

      {stat.description !== undefined ? (
        <span className={`flex items-center gap-1.5 text-sm ${TONE_TEXT[tone]}`}>
          {DescriptionIcon ? <DescriptionIcon className="size-4" /> : null}
          {stat.description}
        </span>
      ) : null}
    </div>
  )
}

/**
 * Renders a `widget` node ([[0172]]): the context around a stat, a chart, or
 * both. The title and the description are the head, the footnote and the
 * caption are the foot, and the stat and the chart draw between them, the
 * stat first.
 *
 * The chart draws through the chart registry on the context, by its kind,
 * and a kind nothing can draw gets the registry's fallback in its place. A
 * chart takes no tone: its colours are the theme's chart tokens.
 *
 * The context is the widget's own data, so it draws wherever the widget
 * draws: as one tile of a group, or alone in a panel. A widget that carries
 * none of it draws no head and no foot rather than empty ones.
 *
 * Icons are named by the server and looked up in the icon registry; a name
 * that is not there draws no icon instead of failing. The footnote's tone is
 * a meaning, and the theme decides what colour it comes out.
 *
 * How it is bounded is its container's business, the same as every widget.
 */
export function WidgetBlock({ node }: { node: WidgetNode }): React.ReactElement {
  const { icons, charts } = useBacklit()
  const pending = usePending()
  const TitleIcon = node.titleIcon ? icons[node.titleIcon] : undefined
  const FootnoteIcon = node.footnoteIcon ? icons[node.footnoteIcon] : undefined
  const head = node.title !== undefined || node.description !== undefined
  const foot = node.footnote !== undefined || node.caption !== undefined
  const ChartOfKind =
    node.chart === undefined
      ? undefined
      : (((charts as Record<string, unknown>)[node.chart.kind] as ChartComponent | undefined) ??
        charts.fallback)

  // The widget is stale while a new response loads, so it is its own region
  // ([[0186]]). The region is the root element, and it keeps the `widget` slot.
  return (
    <PendingRegion className="flex flex-col gap-4 p-5" data-slot="widget" pending={pending}>
      {head ? (
        <div className="flex flex-col gap-1" data-slot="widget-head">
          {node.title !== undefined ? (
            <span className="flex items-center gap-2 font-medium text-foreground text-sm">
              {TitleIcon ? <TitleIcon className="size-4 text-muted-foreground" /> : null}
              {node.title}
            </span>
          ) : null}
          {node.description !== undefined ? (
            <span className="text-muted-foreground text-sm">{node.description}</span>
          ) : null}
        </div>
      ) : null}

      {node.stat !== undefined ? <WidgetStat stat={node.stat} /> : null}

      {node.chart !== undefined && ChartOfKind !== undefined ? (
        <div data-slot="widget-chart">
          <ChartOfKind node={node.chart} />
        </div>
      ) : null}

      {foot ? (
        <div className="flex flex-col gap-1" data-slot="widget-foot">
          {node.footnote !== undefined ? (
            <span
              className={`flex items-center gap-1.5 font-medium text-sm ${TONE_TEXT[node.footnoteTone ?? 'neutral']}`}
            >
              {FootnoteIcon ? <FootnoteIcon className="size-4" /> : null}
              {node.footnote}
            </span>
          ) : null}
          {node.caption !== undefined ? (
            <span className="text-muted-foreground text-xs">{node.caption}</span>
          ) : null}
        </div>
      ) : null}
    </PendingRegion>
  )
}
