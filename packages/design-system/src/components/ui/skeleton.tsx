import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * A shimmering placeholder bar shown while content loads for the first time.
 *
 * `width` and `height` set the bar size as plain props (a number in pixels or
 * any CSS length), so callers size a placeholder without inline styles or
 * arbitrary classes. It is hidden from assistive technology by default; pass
 * `role="status"`, `aria-label` and `aria-hidden={false}` to expose a
 * standalone skeleton.
 */
function Skeleton({
  width,
  height,
  className,
  style,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  width?: React.CSSProperties['width']
  height?: React.CSSProperties['height']
}) {
  const variantClasses = getVariantClasses('cn-skeleton', {})
  const inlineStyle: React.CSSProperties | undefined =
    width !== undefined || height !== undefined || style !== undefined
      ? {
          ...style,
          ...(width !== undefined ? { width } : {}),
          ...(height !== undefined ? { height } : {}),
        }
      : undefined

  return (
    <div
      data-slot="skeleton"
      aria-hidden
      style={inlineStyle}
      className={cn(
        'h-4 w-full rounded-md bg-linear-to-r from-foreground/9 from-25% via-foreground/4 via-50% to-foreground/9 to-75% bg-size-[200%_100%] animate-skeleton motion-reduce:animate-none',
        className,
        variantClasses
      )}
      {...props}
    />
  )
}

export { Skeleton }
