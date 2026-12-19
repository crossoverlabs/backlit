import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Plain `<button>` and `<a>` elements passed in `action` get the control look
 * through `:where(a, button)` so a theme or a custom button overrides them
 * without fighting specificity. The button trims its text box to the cap
 * height and the baseline so the vertical padding looks equal, and scales to
 * 0.96 while pressed.
 */
const actionClasses =
  'mt-5 [&>:where(a,button)]:inline-block [&>:where(a,button)]:cursor-pointer [&>:where(a,button)]:rounded-md [&>:where(a,button)]:border [&>:where(a,button)]:border-border [&>:where(a,button)]:bg-card [&>:where(a,button)]:px-3 [&>:where(a,button)]:py-2 [&>:where(a,button)]:text-sm [&>:where(a,button)]:font-medium [&>:where(a,button)]:text-foreground [&>:where(a,button)]:no-underline [&>:where(a,button)]:shadow-control [&>:where(a,button)]:[text-box:trim-both_cap_alphabetic] [&>:where(a,button)]:transition-[color,background-color,border-color,box-shadow,scale] [&>:where(a,button)]:duration-150 [&>:where(a,button)]:outline-none [&>:where(a,button)]:hover:bg-secondary [&>:where(a,button)]:focus-visible:border-ring [&>:where(a,button)]:focus-visible:ring-2 [&>:where(a,button)]:focus-visible:ring-ring/50 [&>:where(a,button)]:active:scale-96'

/**
 * A full-area error shown when content fails to load for the first time.
 *
 * It lays out an optional icon tile, a title, an optional one-line
 * description, optional monospace metadata (such as an error code), and an
 * optional action (a button or a link).
 */
function ErrorState({
  icon,
  title,
  description,
  meta,
  action,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'title' | 'children'> & {
  icon?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  meta?: React.ReactNode
  action?: React.ReactNode
}) {
  const hasIcon = icon !== undefined && icon !== null && typeof icon !== 'boolean' && icon !== ''
  const hasDescription =
    description !== undefined &&
    description !== null &&
    typeof description !== 'boolean' &&
    description !== ''
  const hasMeta = meta !== undefined && meta !== null && typeof meta !== 'boolean' && meta !== ''
  const hasAction =
    action !== undefined && action !== null && typeof action !== 'boolean' && action !== ''

  return (
    <div
      data-slot="error-state"
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center px-6 py-16 text-center',
        className,
        getVariantClasses('cn-error-state', {})
      )}
      {...props}
    >
      {hasIcon && (
        <div
          data-slot="error-state-icon"
          aria-hidden
          className={cn(
            'mb-4 flex size-11 shrink-0 items-center justify-center rounded-lg bg-card text-muted-foreground shadow-surface [&>svg]:size-5',
            getVariantClasses('cn-error-state-icon', {})
          )}
        >
          {icon}
        </div>
      )}
      <h2
        data-slot="error-state-title"
        className={cn(
          'text-base font-medium tracking-[-0.01em] text-balance text-foreground',
          getVariantClasses('cn-error-state-title', {})
        )}
      >
        {title}
      </h2>
      {hasDescription && (
        <p
          data-slot="error-state-description"
          className={cn(
            'mt-1.5 max-w-sm text-sm text-pretty text-muted-foreground',
            getVariantClasses('cn-error-state-description', {})
          )}
        >
          {description}
        </p>
      )}
      {hasMeta && (
        <p
          data-slot="error-state-meta"
          className={cn(
            'mt-2 font-mono text-xs tabular-nums text-muted-foreground',
            getVariantClasses('cn-error-state-meta', {})
          )}
        >
          {meta}
        </p>
      )}
      {hasAction && (
        <div
          data-slot="error-state-action"
          className={cn(actionClasses, getVariantClasses('cn-error-state-action', {}))}
        >
          {action}
        </div>
      )}
    </div>
  )
}

export { ErrorState }
