import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/*
 * Use inline-block so `text-box` can trim the text to the cap height and
 * baseline. This keeps the vertical padding even and aligns the badge with
 * nearby text. Lower inline icons by 0.125em to center them on capital letters
 * and leave 4px between each icon and the text. The theme supplies both the
 * foreground and fill through `data-tone`, so a new tone needs only a CSS
 * rule.
 */
const badgeClasses =
  'group/badge inline-block w-fit shrink-0 rounded-4xl border border-transparent bg-(--tone)/10 px-2 py-1.25 text-xs font-medium whitespace-nowrap text-(--tone-foreground) [text-box:trim-both_cap_alphabetic] transition-[color,background-color,border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [a]:hover:bg-(--tone)/20 [&>svg]:pointer-events-none [&>svg]:inline-block [&>svg]:size-3! [&>svg]:align-[-0.125em] [&>svg[data-icon=inline-end]]:ms-1 [&>svg[data-icon=inline-start]]:me-1'

/**
 * Display a short label such as an order status. The badge sets `data-tone` to
 * select a theme color. Missing or unrecognized tones use neutral styling.
 */
function Badge({
  className,
  tone = 'neutral',
  render,
  ...props
}: useRender.ComponentProps<'span'> & {
  tone?: string | undefined
}) {
  const variantClasses = getVariantClasses('cn-badge', {})

  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeClasses, className, variantClasses),
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
      tone,
    },
  })
}

export { Badge }
