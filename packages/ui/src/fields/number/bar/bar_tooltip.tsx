/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Meter, Tooltip, TooltipContent, TooltipTrigger } from '@usebacklit/design-system'

import type { Share } from './share.ts'

/**
 * A bar with no text next to it. Its fill takes the tone of the field. Its
 * text shows in a tooltip when the pointer rests on the bar, or when the bar
 * gets the keyboard focus.
 */
export function BarTooltip({
  share,
  label,
  tone,
  children,
}: {
  share: Share
  label: string
  tone: string | undefined
  children: React.ReactNode
}): React.ReactNode {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Meter
            {...share.toMeter()}
            aria-label={label}
            tone={tone}
            tabIndex={0}
            className="w-32 shrink-0"
          />
        }
      />
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  )
}
