import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import type { IndicatorTone } from './indicator.tsx'

/*
 * The text colour of each tone. It uses the tokens that `Badge` uses for its
 * text: the darker foreground token in light mode, so a warning text stays
 * readable on a light surface, and the base token in dark mode.
 */
const TONE_CLASSES: Record<IndicatorTone, string> = {
  neutral: 'text-muted-foreground',
  info: 'text-info-foreground dark:text-info',
  success: 'text-success-foreground dark:text-success',
  warning: 'text-warning-foreground dark:text-warning',
  danger: 'text-destructive-foreground dark:text-destructive',
}

/**
 * A text in the colour of a tone, such as a negative amount in the danger
 * tone. The tones are the ones the protocol names: neutral, info, success,
 * warning and danger. It changes the colour only; the size and the weight
 * come from its context.
 */
function ToneText({
  tone,
  className,
  ...props
}: React.ComponentProps<'span'> & { tone: IndicatorTone }) {
  const variantClasses = getVariantClasses('cn-tone-text', { tone })
  const classes = cn(TONE_CLASSES[tone], className, variantClasses)

  return <span data-slot="tone-text" data-tone={tone} className={classes} {...props} />
}

export { ToneText }
