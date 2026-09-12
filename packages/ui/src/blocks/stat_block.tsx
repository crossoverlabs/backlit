/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { Tone, StatWidget } from '@backlit/contract'

import { useBacklit } from '../context.ts'

/**
 * Maps the meaning a stat declares — success, danger and so on — to the theme's
 * text colour for it. A stat declares one meaning for the whole card, and this
 * component uses it on the description line and the sparkline, which is where a
 * figure going up or down actually reads.
 */
export const TONE_TEXT = {
  neutral: 'text-muted-foreground',
  info: 'text-info-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  danger: 'text-destructive-foreground',
} as const satisfies Record<Tone, string>

/**
 * A tiny inline line graph: the values scaled to fit a fixed box and drawn as a
 * single polyline. It uses no charting library and has no axes or labels on
 * purpose — it is there to give the figure above it some shape, not to be read
 * precisely. A real chart is a different node with its own component.
 *
 * A series where every value is the same has no range to scale against, so it is
 * drawn along the middle instead of dividing by zero.
 */
export function Sparkline({ values }: { values: number[] }): React.ReactElement | null {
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
 * Renders a `stat` node: a single figure with a label, and optionally an icon, a
 * description and a sparkline.
 *
 * The value is printed exactly as it arrived. Currency, locale and rounding were
 * all decided on the server, so nothing is reformatted here. `tabular-nums`
 * keeps the digits aligned when several stats sit in a row.
 *
 * Icons are named by the server and looked up in the icon registry; a name that
 * is not there draws no icon instead of failing. A stat holds no child nodes, so
 * nothing here renders back through `BacklitNode`.
 *
 * How it is bounded is its container's business: a group of stats sits in a
 * widget group and a lone stat in a panel, so a figure that boxed itself would
 * always be boxed twice.
 */
export function StatBlock({ node }: { node: StatWidget }): React.ReactElement {
  const { icons } = useBacklit()
  const Icon = node.titleIcon ? icons[node.titleIcon] : undefined
  const DescriptionIcon = node.descriptionIcon ? icons[node.descriptionIcon] : undefined
  const toneText = TONE_TEXT[node.tone ?? 'neutral']

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-muted-foreground">
          {Icon ? <Icon className="size-4" /> : null}
          <span className="font-medium text-sm">{node.title}</span>
        </div>

        <span className="font-heading font-semibold text-2xl text-foreground tabular-nums tracking-tight">
          {node.value}
        </span>

        {node.description !== undefined ? (
          <span className={`flex items-center gap-1.5 text-sm ${toneText}`}>
            {DescriptionIcon ? <DescriptionIcon className="size-4" /> : null}
            {node.description}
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
      </div>
    </div>
  )
}
