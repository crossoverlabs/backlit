/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Card, CardHeader } from '@backlit/design-system'
import type { Tone } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { SparklineProps, StatBlockProps } from '../types.ts'

/**
 * Maps a tone ([[0053]]) to the theme's foreground token. The stat carries one
 * tone for the whole widget and this renderer spends it on the description line
 * and the sparkline stroke, which is where a figure's direction reads; another
 * renderer may spend it elsewhere ([[0058]]).
 */
const TONE_TEXT = {
  neutral: 'text-muted-foreground',
  info: 'text-info-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  danger: 'text-destructive-foreground',
} as const satisfies Record<Tone, string>

/**
 * The stat's sparkline: the node's values normalised into a viewBox and drawn as
 * a polyline. It is deliberately dependency-free and unlabelled — the points are
 * context for the figure above them, not a chart, and a chart widget when it
 * lands is its own node rather than a bigger version of this ([[0058]]).
 *
 * A flat series has no range to normalise against, so it draws down the middle
 * rather than dividing by zero.
 */
export function Sparkline({ values }: SparklineProps): React.ReactElement | null {
  if (values.length < 2) {
    return null
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100
      const y = range === 0 ? 50 : 100 - ((value - min) / range) * 100
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg aria-hidden="true" className="h-8 w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      <polyline
        fill="none"
        points={points}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

/**
 * Renders a protocol `stat` node ([[0058]]): one pre-formatted figure with its
 * label. The value is printed as it arrived — the producer already resolved
 * currency, locale and rounding — with `tabular-nums` so a row of stats aligns
 * on its digits.
 *
 * Icons are resolved by token from the registry ([[0052]]); an unknown token
 * renders no icon rather than failing. The widget has no slots, so nothing here
 * dispatches back through `BacklitNode`.
 */
export function StatBlock({ node }: StatBlockProps): React.ReactElement {
  const { icons } = useBacklit()
  const Icon = node.icon ? icons[node.icon] : undefined
  const DescriptionIcon = node.description?.icon ? icons[node.description.icon] : undefined
  const toneText = TONE_TEXT[node.tone ?? 'neutral']

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          {Icon ? <Icon className="size-4" /> : null}
          <span className="font-medium text-sm">{node.title}</span>
        </div>

        <span className="font-heading font-semibold text-2xl text-foreground tabular-nums tracking-tight">
          {node.value}
        </span>

        {node.description ? (
          <span className={`flex items-center gap-1.5 text-sm ${toneText}`}>
            {DescriptionIcon ? <DescriptionIcon className="size-4" /> : null}
            {node.description.text}
          </span>
        ) : null}

        {node.points ? (
          <div className="flex flex-col gap-1">
            <div className={toneText}>
              <Sparkline values={node.points.values} />
            </div>
            {node.points.label ? (
              <span className="text-muted-foreground text-xs">{node.points.label}</span>
            ) : null}
          </div>
        ) : null}
      </CardHeader>
    </Card>
  )
}
