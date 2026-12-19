import type * as React from 'react'

import { Icon } from '../../icons/icon.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Uses `bg-card` rather than `bg-popover` so `--muted-foreground` meets WCAG
 * AA contrast in the dark mode too. Outer radius (`rounded-xl`, 14px) matches
 * the inner action button (`rounded-sm`, 6px) plus the 8px right padding.
 */
const surfaceClasses =
  'inline-flex max-w-lg items-center gap-3 rounded-xl border border-border bg-card py-2.5 pr-3.5 pl-3.5 text-sm text-card-foreground shadow-overlay has-data-[slot=floating-status-action]:pr-2'

const actionClasses =
  'shrink-0 [&>:where(a,button)]:inline-block [&>:where(a,button)]:cursor-pointer [&>:where(a,button)]:rounded-sm [&>:where(a,button)]:border [&>:where(a,button)]:border-border [&>:where(a,button)]:bg-background [&>:where(a,button)]:px-2.5 [&>:where(a,button)]:py-1.5 [&>:where(a,button)]:text-xs [&>:where(a,button)]:font-medium [&>:where(a,button)]:text-foreground [&>:where(a,button)]:no-underline [&>:where(a,button)]:shadow-control [&>:where(a,button)]:[text-box:trim-both_cap_alphabetic] [&>:where(a,button)]:transition-[color,background-color,border-color,box-shadow,scale] [&>:where(a,button)]:duration-150 [&>:where(a,button)]:outline-none [&>:where(a,button)]:hover:bg-secondary [&>:where(a,button)]:focus-visible:border-ring [&>:where(a,button)]:focus-visible:ring-2 [&>:where(a,button)]:focus-visible:ring-ring/50 [&>:where(a,button)]:active:scale-96'

/** A floating status with a warning icon and `role="alert"`. */
function WarningFloatingStatus({
  title,
  description,
  action,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  const hasDescription =
    description !== undefined &&
    description !== null &&
    typeof description !== 'boolean' &&
    description !== ''
  const hasAction =
    action !== undefined && action !== null && typeof action !== 'boolean' && action !== ''

  return (
    <div
      data-slot="floating-status"
      data-icon="warning"
      role="alert"
      className={cn(
        surfaceClasses,
        className,
        getVariantClasses('cn-floating-status', { icon: 'warning' })
      )}
      {...props}
    >
      <span
        data-slot="floating-status-icon"
        data-tone="warning"
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center text-(--tone-foreground) [&>svg]:size-4',
          getVariantClasses('cn-floating-status-icon', {})
        )}
      >
        <Icon name="warning" />
      </span>
      <div
        data-slot="floating-status-content"
        className={cn('min-w-0 flex-1', getVariantClasses('cn-floating-status-content', {}))}
      >
        <p
          data-slot="floating-status-title"
          className={cn(
            'leading-snug font-medium text-card-foreground',
            getVariantClasses('cn-floating-status-title', {})
          )}
        >
          {title}
        </p>
        {hasDescription && (
          <p
            data-slot="floating-status-description"
            className={cn(
              'leading-snug text-xs text-muted-foreground',
              getVariantClasses('cn-floating-status-description', {})
            )}
          >
            {description}
          </p>
        )}
      </div>
      {hasAction && (
        <div
          data-slot="floating-status-action"
          className={cn(actionClasses, getVariantClasses('cn-floating-status-action', {}))}
        >
          {action}
        </div>
      )}
    </div>
  )
}

export { WarningFloatingStatus }
