import { CircleNotchIcon } from '@phosphor-icons/react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The loading indicator.
 *
 * It is decorative. It gets `aria-hidden`, and the element that changes state
 * announces the change. A live region that enters the page together with its
 * content is not announced by all screen readers, so the icon must not carry
 * the message.
 *
 * It sets no size class. The icon gets its size from the `width` and `height`
 * attributes, which are `1em` by default. A parent that sizes its icons, such
 * as the button, uses a rule that skips an element with a `size-*` class. An
 * element with no size class follows its parent.
 */
function Spinner({ className, ...props }: React.ComponentProps<typeof CircleNotchIcon>) {
  const variantClasses = getVariantClasses('cn-spinner', {})
  const classes = cn('animate-spin', className, variantClasses)

  return <CircleNotchIcon data-slot="spinner" aria-hidden="true" className={classes} {...props} />
}

export { Spinner }
