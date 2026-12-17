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
 * The short text is the trigger of the tooltip. It gets the keyboard focus,
 * so a person who does not use a pointer can read the full value too.
 */
const triggerClasses =
  'rounded-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50'

/**
 * A number that the locale shortens, in its short text with its tone, its
 * prefix and its suffix. A tooltip shows the full text, with the prefix and
 * the suffix and with no tone.
 */
function CompactFormNumberValue({
  number,
  tone,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  number: FormattedNumber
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
        {joinAffixes(number.toCompactText(), prefix, suffix)}
      </TooltipTrigger>
      <TooltipContent className="tabular-nums">
        {joinAffixes(number.toText(), prefix, suffix)}
      </TooltipContent>
    </Tooltip>
  )
}

export { CompactFormNumberValue }
