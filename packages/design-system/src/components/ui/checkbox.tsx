import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/icon.tsx'

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  const variantClasses = getVariantClasses('cn-checkbox', {})
  const baseClasses =
    'peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-[color,background-color,border-color] outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:data-indeterminate:bg-primary data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary'
  const classes: CheckboxPrimitive.Root.Props['className'] =
    typeof className === 'function'
      ? (state) => cn(baseClasses, className(state), variantClasses)
      : cn(baseClasses, className, variantClasses)

  const indicatorVariantClasses = getVariantClasses('cn-checkbox-indicator', {})
  const indicatorClasses = cn(
    'grid place-content-center text-current transition-none [&>svg]:size-3.5',
    indicatorVariantClasses
  )

  return (
    <CheckboxPrimitive.Root data-slot="checkbox" className={classes} {...props}>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className={indicatorClasses}>
        {/* Show a dash for a mixed state, such as a partially selected group. */}
        <Icon name="check" className="in-data-indeterminate:hidden" />
        <span className="hidden h-0.5 w-2 rounded-full bg-current in-data-indeterminate:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
