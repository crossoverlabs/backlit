import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Marks content that is stale while newer content loads. The old content stays
 * on screen, so the layout does not move.
 *
 * When `pending` is true the region dims its children, sets `aria-busy`, and
 * stops pointer events, because a click on stale content can act on a thing
 * that the new content does not contain. It draws no spinner and no progress
 * bar. The page shows one indicator for many regions, and the region that owns
 * the request draws it.
 *
 * The region is a `div` by default. Give it `render` where a `div` is not
 * permitted, for example `render={<TableBody />}` to mark the rows of a table
 * and leave its header sharp.
 *
 * The region decides its own wait. The dim starts 200 ms after `pending`
 * becomes true, so content that is replaced before then does not change on
 * screen. It ends at once. With reduced motion the dim has the same delay and
 * no transition.
 */
function PendingRegion({
  pending,
  className,
  render,
  ...props
}: useRender.ComponentProps<'div'> & { pending: boolean }) {
  const variantClasses = getVariantClasses('cn-pending-region', {})

  return useRender({
    defaultTagName: 'div',
    props: mergeProps<'div'>(
      {
        'data-slot': 'pending-region',
        'data-pending': pending ? '' : undefined,
        'aria-busy': pending,
        'className': cn(
          'transition-opacity duration-200 data-pending:pointer-events-none data-pending:opacity-60 data-pending:delay-200 motion-reduce:duration-0',
          className,
          variantClasses
        ),
      } as React.ComponentProps<'div'>,
      props
    ),
    render,
  })
}

export { PendingRegion }
