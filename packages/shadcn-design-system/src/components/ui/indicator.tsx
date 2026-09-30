import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** The meanings a mark can carry, each drawn with the theme's token for it. */
type IndicatorTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

/** How many hues the indicator palette holds: `--indicator-1` to `--indicator-10`. */
const INDICATOR_HUES = 10

const TONE_COLOR: Record<IndicatorTone, string> = {
  neutral: 'var(--muted-foreground)',
  info: 'var(--info)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--destructive)',
}

type IndicatorProps = Omit<React.ComponentProps<'span'>, 'color'> & {
  /** A CSS colour, drawn as given. It wins over the tone and the hue. */
  color?: string | undefined
  /** A meaning, drawn with the theme's token for it. It wins over the hue. */
  tone?: IndicatorTone | undefined
  /** An index into the indicator palette, from one to ten. */
  hue?: number | undefined
}

/**
 * The mark before a value that tells records apart at a glance ([[0200]]).
 *
 * It is decorative and gets `aria-hidden`: the value beside it carries the
 * meaning. The colour comes from the first of three sources it is given, a
 * colour as it is, a tone through the theme's token, or a hue from the
 * indicator palette. With none it draws neutral.
 */
function Indicator({ color, tone, hue, className, style, ...props }: IndicatorProps) {
  const resolved =
    color ??
    (tone !== undefined
      ? TONE_COLOR[tone]
      : hue !== undefined
        ? `var(--indicator-${hue})`
        : TONE_COLOR.neutral)

  const variantClasses = getVariantClasses('cn-indicator', { tone: tone ?? null })
  const classes = cn(
    'inline-block size-2 shrink-0 rounded-full bg-(--indicator-color)',
    className,
    variantClasses
  )

  return (
    <span
      data-slot="indicator"
      aria-hidden="true"
      className={classes}
      style={{ '--indicator-color': resolved, ...style } as React.CSSProperties}
      {...props}
    />
  )
}

/**
 * An `Indicator` before a text, such as "● Urgent". It takes the colour props
 * of `Indicator` (`tone`, `hue` or `color`) for the mark; the text keeps the
 * colour of its context.
 */
function IndicatorText({ color, tone, hue, className, children, ...props }: IndicatorProps) {
  const variantClasses = getVariantClasses('cn-indicator-text', {})
  const classes = cn('inline-flex items-center gap-2', className, variantClasses)

  return (
    <span data-slot="indicator-text" className={classes} {...props}>
      <Indicator color={color} tone={tone} hue={hue} />
      {children}
    </span>
  )
}

export { Indicator, IndicatorText, INDICATOR_HUES, type IndicatorTone }
