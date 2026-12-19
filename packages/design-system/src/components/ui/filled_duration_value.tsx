import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { joinAffixes } from '../../lib/join_affixes.ts'
import { cn } from '../../lib/utils.ts'
import { TextTone } from '../../tone/text_tone.ts'

/** Display the formatted duration with its tone and any prefix or suffix. */
function FilledDurationValue({
  value,
  format,
  tone,
  prefix,
  suffix,
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children' | 'prefix'> & {
  value: Partial<Record<Intl.DurationFormatUnit, number>>
  format?: Intl.DurationFormatOptions | undefined
  tone?: string | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}) {
  const textTone = new TextTone(tone)
  const durationText = new Intl.DurationFormat(undefined, format).format(value)

  return (
    <span
      data-slot="duration-value"
      data-tone={textTone.toAttribute()}
      className={cn(
        'tabular-nums',
        textTone.toClassName(),
        className,
        getVariantClasses('cn-duration-value', { state: 'filled' })
      )}
      {...props}
    >
      {joinAffixes(durationText, prefix, suffix)}
    </span>
  )
}

export { FilledDurationValue }
