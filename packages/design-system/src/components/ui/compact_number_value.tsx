import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { cn } from '../../lib/utils.ts'
import { FormattedNumber } from '../../number/formatted_number.ts'
import { TextTone } from '../../tone/text_tone.ts'
import { NumberValue } from './number_value.tsx'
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
 * A number in its short form, such as "12.5K" for 12,480. It takes the props
 * of `NumberValue`: `format` goes to `Intl.NumberFormat` in the locale of the
 * browser, with `notation: 'compact'` and at most 1 fraction digit. A tooltip
 * shows the full value with `format` when the pointer rests on the number, or
 * when the number gets the keyboard focus.
 *
 * The locale decides what shortens. When `Intl.NumberFormat` does not shorten
 * the value, such as $12.50, or 12,480 in `de-DE`, it draws the full value as
 * `NumberValue` does, with no tooltip. `null` draws "—" alone in the muted
 * colour.
 *
 * `tone` colours the short text as `NumberValue` colours a number: it writes
 * `data-tone` and draws in `--tone-foreground`, except for `neutral`. The
 * full value in the tooltip has no tone.
 *
 * `prefix` and `suffix` are free text around the value, joined with a space,
 * in the short form and in the full value of the tooltip: "12.5K views", and
 * "12,480 views" on hover. They take the colour of the text that they wrap.
 */
function CompactNumberValue({
  value,
  format,
  tone,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: number | null
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const number = value === null ? null : new FormattedNumber(value, format)

  if (number === null || !number.hasCompactForm()) {
    return (
      <NumberValue
        data-slot="number-value"
        value={value}
        format={format}
        tone={tone}
        prefix={prefix}
        suffix={suffix}
        className={className}
        {...props}
      />
    )
  }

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

export { CompactNumberValue }
