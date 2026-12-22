import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Soft tone wash with a 1px tinted border (Option B). Neutral uses the theme
 * surface and border tokens (`bg-secondary` in light mode, `bg-card` in dark
 * mode so the 1px `--border` stays visible). Non-neutral tones draw their tint,
 * border, and title color from `--tone` and `--tone-foreground` via `data-tone`,
 * so custom tones need only a CSS rule.
 */
const calloutClasses =
  'group/callout flex flex-col gap-1 rounded-lg border border-(--tone)/25 bg-(--tone)/8 px-4 py-3 text-sm data-[tone=neutral]:border-border data-[tone=neutral]:bg-secondary dark:border-(--tone)/25 dark:bg-(--tone)/12 dark:data-[tone=neutral]:bg-card'

/**
 * Highlight a short inline message with a title, an optional description, and a
 * semantic tone. Sets `data-tone` to select a theme color; missing or
 * unrecognized tones fall back to neutral styling. Renders with no `role` by
 * default so callers opt in to `role="alert"` or `role="status"` when needed.
 */
function Callout({
  title,
  description,
  tone = 'neutral',
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  title: React.ReactNode
  description?: React.ReactNode
  tone?: string | undefined
}) {
  const hasDescription =
    description !== undefined &&
    description !== null &&
    typeof description !== 'boolean' &&
    description !== ''

  return (
    <div
      data-slot="callout"
      data-tone={tone}
      className={cn(calloutClasses, className, getVariantClasses('cn-callout', {}))}
      {...props}
    >
      <p
        data-slot="callout-title"
        className={cn(
          'leading-snug font-medium text-(--tone-foreground) group-data-[tone=neutral]/callout:text-foreground',
          getVariantClasses('cn-callout-title', {})
        )}
      >
        {title}
      </p>
      {hasDescription && (
        <p
          data-slot="callout-description"
          className={cn(
            'leading-snug text-pretty text-foreground/80',
            getVariantClasses('cn-callout-description', {})
          )}
        >
          {description}
        </p>
      )}
    </div>
  )
}

export { Callout }
