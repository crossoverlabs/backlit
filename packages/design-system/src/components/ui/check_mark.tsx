import type * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/**
 * A true or false value, read at a glance. True draws the check icon in the
 * text colour. False draws a muted dash, and not an empty space, because an
 * empty space reads as "no value", which is a different state.
 *
 * The labels name the value for a screen reader, and default to "Yes" and
 * "No". The caller passes translated labels.
 */
function CheckMark({
  checked,
  checkedLabel = 'Yes',
  uncheckedLabel = 'No',
  className,
  ...props
}: Omit<React.ComponentProps<'span'>, 'children'> & {
  checked: boolean
  checkedLabel?: string
  uncheckedLabel?: string
}) {
  const variantClasses = getVariantClasses('cn-check-mark', {
    state: checked ? 'checked' : 'unchecked',
  })
  const classes = cn(
    'inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-3.5',
    checked ? 'text-foreground' : 'text-muted-foreground',
    className,
    variantClasses
  )

  return (
    <span
      data-slot="check-mark"
      data-checked={checked}
      role="img"
      aria-label={checked ? checkedLabel : uncheckedLabel}
      className={classes}
      {...props}
    >
      {checked ? (
        <Icon name="check" aria-hidden />
      ) : (
        <span aria-hidden className="h-0.5 w-2 rounded-full bg-current" />
      )}
    </span>
  )
}

export { CheckMark }
