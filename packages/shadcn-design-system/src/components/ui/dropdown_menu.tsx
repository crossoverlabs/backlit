import * as React from 'react'
import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
  align = 'start',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'>) {
  const positionerVariantClasses = getVariantClasses('cn-dropdown-menu-positioner', {})
  const positionerClasses = cn('isolate z-50 outline-none', positionerVariantClasses)

  const variantClasses = getVariantClasses('cn-dropdown-menu-content', {})
  const classes = cn(
    'z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95',
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className={positionerClasses}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup data-slot="dropdown-menu-content" className={classes} {...props} />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-label', {})
  const classes = cn(
    'px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7',
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={classes}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean
  variant?: 'default' | 'destructive'
}) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-item', { variant })
  const classes = cn(
    "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={classes}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-sub-trigger', {})
  const classes = cn(
    "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={classes}
      {...props}
    >
      {children}
      <Icon name="caret-right" className="ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  align = 'start',
  alignOffset = -3,
  side = 'right',
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-sub-content', {})
  const classes = cn(
    'w-auto min-w-[96px] rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    className,
    variantClasses
  )

  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={classes}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-checkbox-item', {})
  const classes = cn(
    "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  const indicatorVariantClasses = getVariantClasses('cn-dropdown-menu-checkbox-item-indicator', {})
  const indicatorClasses = cn(
    'pointer-events-none absolute right-2 flex items-center justify-center',
    indicatorVariantClasses
  )

  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={classes}
      checked={checked}
      {...props}
    >
      <span className={indicatorClasses} data-slot="dropdown-menu-checkbox-item-indicator">
        <MenuPrimitive.CheckboxItemIndicator>
          <Icon name="check" />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-radio-item', {})
  const classes = cn(
    "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  const indicatorVariantClasses = getVariantClasses('cn-dropdown-menu-radio-item-indicator', {})
  const indicatorClasses = cn(
    'pointer-events-none absolute right-2 flex items-center justify-center',
    indicatorVariantClasses
  )

  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={classes}
      {...props}
    >
      <span className={indicatorClasses} data-slot="dropdown-menu-radio-item-indicator">
        <MenuPrimitive.RadioItemIndicator>
          <Icon name="check" />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

/**
 * A radio group that a menu row shows as one compact control: the items sit
 * side by side in a pill, and each item is an icon. Use it for a setting with
 * few values, for example the colour mode. Put it in a `DropdownMenuGroup`
 * with a `DropdownMenuLabel`, which gives the group its name.
 */
function DropdownMenuSegmentedRadioGroup({ className, ...props }: MenuPrimitive.RadioGroup.Props) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-segmented-radio-group', {})
  const classes = cn(
    'flex shrink-0 items-center gap-0.5 rounded-full bg-muted p-0.5',
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-segmented-radio-group"
      className={classes}
      {...props}
    />
  )
}

/**
 * One value of a segmented radio group. The item shows an icon only, so it
 * requires an `aria-label`. The selected item has a raised background. The
 * item does not close the menu, so a person sees the result of the selection.
 */
function DropdownMenuSegmentedRadioItem({
  className,
  ...props
}: MenuPrimitive.RadioItem.Props & { 'aria-label': string }) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-segmented-radio-item', {})
  const classes = cn(
    "flex size-7 cursor-default items-center justify-center rounded-full text-muted-foreground outline-hidden select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-background data-checked:text-foreground data-checked:shadow-xs data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-segmented-radio-item"
      className={classes}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: MenuPrimitive.Separator.Props) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-separator', {})
  const classes = cn('-mx-1 my-1 h-px bg-border', className, variantClasses)

  return (
    <MenuPrimitive.Separator data-slot="dropdown-menu-separator" className={classes} {...props} />
  )
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-dropdown-menu-shortcut', {})
  const classes = cn(
    'ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground',
    className,
    variantClasses
  )

  return <span data-slot="dropdown-menu-shortcut" className={classes} {...props} />
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSegmentedRadioGroup,
  DropdownMenuSegmentedRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
