import * as React from 'react'

import { Button, type ButtonProps } from './button.tsx'
import { Icon } from '../../icons/registry.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/** How long the control shows that a copy happened, in milliseconds. */
const COPIED_FOR = 1500

type CopyButtonProps = Omit<ButtonProps, 'children' | 'onClick' | 'value'> & {
  /** The text the control writes to the clipboard. */
  value: string
  /** The accessible name of the control before a copy. */
  label?: string
}

/**
 * The control that writes one value to the clipboard.
 *
 * It is a ghost icon button. After a copy it draws a check for a moment and
 * its name becomes "Copied", so a screen reader hears the change as it
 * happens. The value it writes is the one it is given, never the text drawn
 * beside it ([[0199]]).
 *
 * A clipboard that refuses the write, as one does outside a secure context,
 * leaves the control as it was.
 */
function CopyButton({ value, label = 'Copy', className, ...props }: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) {
      return
    }

    const timer = window.setTimeout(() => setCopied(false), COPIED_FOR)
    return () => window.clearTimeout(timer)
  }, [copied])

  const variantClasses = getVariantClasses('cn-copy-button', {})
  const classes = cn('text-muted-foreground', className, variantClasses)

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? 'Copied' : label}
      data-slot="copy-button"
      data-copied={copied ? '' : undefined}
      className={classes}
      onClick={() => {
        navigator.clipboard.writeText(value).then(
          () => setCopied(true),
          () => undefined
        )
      }}
      {...props}
    >
      <Icon name={copied ? 'check' : 'copy'} />
    </Button>
  )
}

export { CopyButton }
