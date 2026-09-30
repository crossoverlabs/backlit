import * as React from 'react'
import { Select as SelectPrimitive } from '@base-ui/react/select'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/**
 * A list of options in a popup, with the chosen option in the trigger.
 *
 * `SelectValue` writes the chosen option in the trigger. The items of the
 * list are not mounted while the list is closed, so the trigger cannot read
 * their text. Give the options to `Select` as `items`, a list of
 * `{ value, label }`, when a value is not the text that a person reads, such
 * as "us" for "United States". Without `items`, the trigger shows the value.
 * For a trigger that shows more or other text, give `SelectValue` a function
 * of the value as its children.
 */
const Select = SelectPrimitive.Root

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  const variantClasses = getVariantClasses('cn-select-group', {})
  const classes = cn('scroll-my-1 p-1', className, variantClasses)

  return <SelectPrimitive.Group data-slot="select-group" className={classes} {...props} />
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  const variantClasses = getVariantClasses('cn-select-value', {})
  const classes = cn('flex flex-1 text-left', className, variantClasses)

  return <SelectPrimitive.Value data-slot="select-value" className={classes} {...props} />
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: 'sm' | 'default'
}) {
  const variantClasses = getVariantClasses('cn-select-trigger', { size })
  const classes = cn(
    "flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap shadow-control transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={classes}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <Icon name="caret-down" className="pointer-events-none size-4 text-muted-foreground" />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  header,
  showScrollButtons = true,
  side = 'bottom',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    'align' | 'alignOffset' | 'side' | 'sideOffset' | 'alignItemWithTrigger'
  > & {
    header?: React.ReactNode
    showScrollButtons?: boolean
  }) {
  const hasHeader = header !== undefined && header !== null

  const positionerVariantClasses = getVariantClasses('cn-select-positioner', {
    side,
    align,
  })
  const positionerClasses = cn('isolate z-50', positionerVariantClasses)

  const variantClasses = getVariantClasses('cn-select-content', {
    side,
    align,
  })
  const classes = cn(
    'relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    hasHeader ? 'flex flex-col overflow-hidden' : 'overflow-y-auto',
    className,
    variantClasses
  )

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className={positionerClasses}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={classes}
          {...props}
        >
          {hasHeader ? (
            <div className="shrink-0" data-slot="select-header">
              {header}
            </div>
          ) : null}
          {showScrollButtons ? <SelectScrollUpButton /> : null}
          <SelectPrimitive.List className={cn(hasHeader && 'min-h-0 flex-1 overflow-y-auto')}>
            {children}
          </SelectPrimitive.List>
          {showScrollButtons ? <SelectScrollDownButton /> : null}
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
  const variantClasses = getVariantClasses('cn-select-label', {})
  const classes = cn('px-1.5 py-1 text-xs text-muted-foreground', className, variantClasses)

  return <SelectPrimitive.GroupLabel data-slot="select-label" className={classes} {...props} />
}

function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
  const variantClasses = getVariantClasses('cn-select-item', {})
  const classes = cn(
    "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
    className,
    variantClasses
  )

  return (
    <SelectPrimitive.Item data-slot="select-item" className={classes} {...props}>
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
        }
      >
        <Icon name="check" className="pointer-events-none" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  const variantClasses = getVariantClasses('cn-select-separator', {})
  const classes = cn('pointer-events-none -mx-1 my-1 h-px bg-border', className, variantClasses)

  return <SelectPrimitive.Separator data-slot="select-separator" className={classes} {...props} />
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  const variantClasses = getVariantClasses('cn-select-scroll-up-button', {})
  const classes = cn(
    "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={classes}
      {...props}
    >
      <Icon name="caret-up" />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  const variantClasses = getVariantClasses('cn-select-scroll-down-button', {})
  const classes = cn(
    "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={classes}
      {...props}
    >
      <Icon name="caret-down" />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
