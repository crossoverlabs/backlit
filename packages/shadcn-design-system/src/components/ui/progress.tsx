import { Progress as ProgressPrimitive } from '@base-ui/react/progress'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Shows how much of a task is done. A `value` of `null` is the indeterminate
 * state: the task is in progress and its length is not known. The indicator
 * then moves along the track, and with reduced motion it fills the track and
 * does not move.
 *
 * Without children it draws the track and the indicator. Give it an
 * `aria-label`, or a `ProgressLabel` child, so that the bar has a name.
 */
function Progress({ className, children, ...props }: ProgressPrimitive.Root.Props) {
  const variantClasses = getVariantClasses('cn-progress', {})
  const classes = cn('flex w-full flex-col gap-2', className, variantClasses)

  return (
    <ProgressPrimitive.Root data-slot="progress" className={classes} {...props}>
      {children ?? (
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </ProgressPrimitive.Root>
  )
}

function ProgressLabel({ className, ...props }: ProgressPrimitive.Label.Props) {
  const variantClasses = getVariantClasses('cn-progress-label', {})
  const classes = cn('text-sm font-medium', className, variantClasses)

  return <ProgressPrimitive.Label data-slot="progress-label" className={classes} {...props} />
}

function ProgressTrack({ className, ...props }: ProgressPrimitive.Track.Props) {
  const variantClasses = getVariantClasses('cn-progress-track', {})
  const classes = cn(
    'block h-1.5 w-full overflow-hidden rounded-full bg-input',
    className,
    variantClasses
  )

  return <ProgressPrimitive.Track data-slot="progress-track" className={classes} {...props} />
}

function ProgressIndicator({ className, ...props }: ProgressPrimitive.Indicator.Props) {
  const variantClasses = getVariantClasses('cn-progress-indicator', {})
  const classes = cn(
    'block h-full bg-primary transition-all duration-500 data-indeterminate:w-1/3 data-indeterminate:animate-progress-indeterminate data-indeterminate:rounded-full data-indeterminate:transition-none motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:animate-none motion-reduce:data-indeterminate:opacity-60',
    className,
    variantClasses
  )

  return (
    <ProgressPrimitive.Indicator data-slot="progress-indicator" className={classes} {...props} />
  )
}

function ProgressValue({ className, ...props }: ProgressPrimitive.Value.Props) {
  const variantClasses = getVariantClasses('cn-progress-value', {})
  const classes = cn('text-sm tabular-nums', className, variantClasses)

  return <ProgressPrimitive.Value data-slot="progress-value" className={classes} {...props} />
}

export { Progress, ProgressLabel, ProgressTrack, ProgressIndicator, ProgressValue }
