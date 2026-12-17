import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { cn } from '../../lib/utils.ts'
import { FormattedNumber } from '../../number/formatted_number.ts'
import { TextTone } from '../../tone/text_tone.ts'

/**
 * A number with a value, in its full text, with its tone, its prefix and its
 * suffix.
 */
function FilledNumberValue({
  value,
  format,
  tone,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: number
  format?: Intl.NumberFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const textTone = new TextTone(tone)
  const number = new FormattedNumber(value, format)

  return (
    <span
      data-slot="number-value"
      data-tone={textTone.toAttribute()}
      className={cn(
        'tabular-nums',
        textTone.toClassName(),
        className,
        getVariantClasses('cn-number-value', { state: 'filled' })
      )}
      {...props}
    >
      {joinAffixes(number.toText(), prefix, suffix)}
    </span>
  )
}

export { FilledNumberValue }
