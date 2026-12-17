import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { cn } from '../../lib/utils.ts'
import type { FormattedNumber } from '../../number/formatted_number.ts'
import { TextTone } from '../../tone/text_tone.ts'
import { Tooltip } from './tooltip.tsx'
import { TooltipContent } from './tooltip_content.tsx'
import { TooltipTrigger } from './tooltip_trigger.tsx'

/*
 * Make the tooltip trigger focusable so keyboard users can read the full value.
 */
const triggerClasses =
  'rounded-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50'

/**
 * Show the compact value and reveal the full value in a tooltip. Both
 * include the prefix and suffix. Only the compact value uses the tone.
 */
function CompactNumberWithTooltip({
  formattedNumber,
  tone,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  formattedNumber: FormattedNumber
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const textTone = new TextTone(tone)

  return (
    <Tooltip data-slot="compact-number-value-tooltip">
      <TooltipTrigger
        render={
          <span
            data-slot="compact-number-value"
            data-tone={textTone.toAttribute()}
            tabIndex={0}
            className={cn(
              triggerClasses,
              textTone.toClassName(),
              className,
              getVariantClasses('cn-compact-number-value', {})
            )}
            {...props}
          />
        }
      >
        {joinAffixes(formattedNumber.toCompactText(), prefix, suffix)}
      </TooltipTrigger>
      <TooltipContent className="tabular-nums">
        {joinAffixes(formattedNumber.toText(), prefix, suffix)}
      </TooltipContent>
    </Tooltip>
  )
}

export { CompactNumberWithTooltip }
