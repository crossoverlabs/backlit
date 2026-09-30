import * as React from 'react'
import { Combobox as ComboboxPrimitive } from '@base-ui/react'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'
import { Button } from './button.tsx'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './input_group.tsx'

const Combobox = ComboboxPrimitive.Root

function ComboboxValue({ ...props }: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />
}

/**
 * The control that opens the list. It ends with a caret; give `showIcon={false}`
 * when the trigger shows its own state, such as a filter pill.
 */
function ComboboxTrigger({
  className,
  children,
  showIcon = true,
  ...props
}: ComboboxPrimitive.Trigger.Props & { showIcon?: boolean }) {
  const variantClasses = getVariantClasses('cn-combobox-trigger', {})
  const classes = cn("[&_svg:not([class*='size-'])]:size-4", className, variantClasses)

  return (
    <ComboboxPrimitive.Trigger data-slot="combobox-trigger" className={classes} {...props}>
      {children}
      {showIcon ? (
        <Icon name="caret-down" className="pointer-events-none size-4 text-muted-foreground" />
      ) : null}
    </ComboboxPrimitive.Trigger>
  )
}

function ComboboxClear({ className, ...props }: ComboboxPrimitive.Clear.Props) {
  const variantClasses = getVariantClasses('cn-combobox-clear', {})
  const classes = cn(className, variantClasses)

  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      className={classes}
      {...props}
    >
      <Icon name="close" className="pointer-events-none" />
    </ComboboxPrimitive.Clear>
  )
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  ...props
}: ComboboxPrimitive.Input.Props & {
  showTrigger?: boolean
  showClear?: boolean
}) {
  const variantClasses = getVariantClasses('cn-combobox-input', {})
  const classes = cn('w-auto', className, variantClasses)

  return (
    <InputGroup className={classes}>
      <ComboboxPrimitive.Input render={<InputGroupInput disabled={disabled} />} {...props} />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <InputGroupButton
            size="icon-xs"
            variant="ghost"
            render={<ComboboxTrigger />}
            data-slot="input-group-button"
            className="group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent"
            disabled={disabled}
          />
        )}
        {showClear && <ComboboxClear disabled={disabled} />}
      </InputGroupAddon>
      {children}
    </InputGroup>
  )
}

function ComboboxContent({
  className,
  side = 'bottom',
  sideOffset = 6,
  align = 'start',
  alignOffset = 0,
  anchor,
  ...props
}: ComboboxPrimitive.Popup.Props &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    'side' | 'align' | 'sideOffset' | 'alignOffset' | 'anchor'
  >) {
  const positionerVariantClasses = getVariantClasses('cn-combobox-positioner', {
    side,
    align,
  })
  const positionerClasses = cn('isolate z-50', positionerVariantClasses)

  const variantClasses = getVariantClasses('cn-combobox-content', {
    side,
    align,
  })
  const classes = cn(
    'group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[chips=true]:min-w-(--anchor-width) data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 *:data-[slot=input-group]:m-1 *:data-[slot=input-group]:mb-0 *:data-[slot=input-group]:h-8 *:data-[slot=input-group]:border-input/30 *:data-[slot=input-group]:bg-input/30 *:data-[slot=input-group]:shadow-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    className,
    variantClasses
  )

  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className={positionerClasses}
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          data-chips={!!anchor}
          className={classes}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  )
}

function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
  const variantClasses = getVariantClasses('cn-combobox-list', {})
  const classes = cn(
    'no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0',
    className,
    variantClasses
  )

  return <ComboboxPrimitive.List data-slot="combobox-list" className={classes} {...props} />
}

function ComboboxItem({ className, children, ...props }: ComboboxPrimitive.Item.Props) {
  const variantClasses = getVariantClasses('cn-combobox-item', {})
  const indicatorVariantClasses = getVariantClasses('cn-combobox-item-indicator', {})
  const classes = cn(
    "relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <ComboboxPrimitive.Item data-slot="combobox-item" className={classes} {...props}>
      {children}
      <ComboboxPrimitive.ItemIndicator
        render={
          <span
            className={cn(
              'pointer-events-none absolute right-2 flex size-4 items-center justify-center',
              indicatorVariantClasses
            )}
          />
        }
      >
        <Icon name="check" className="pointer-events-none" />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  )
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  const variantClasses = getVariantClasses('cn-combobox-group', {})
  const classes = cn(className, variantClasses)

  return <ComboboxPrimitive.Group data-slot="combobox-group" className={classes} {...props} />
}

function ComboboxLabel({ className, ...props }: ComboboxPrimitive.GroupLabel.Props) {
  const variantClasses = getVariantClasses('cn-combobox-label', {})
  const classes = cn('px-2 py-1.5 text-xs text-muted-foreground', className, variantClasses)

  return <ComboboxPrimitive.GroupLabel data-slot="combobox-label" className={classes} {...props} />
}

function ComboboxCollection({ ...props }: ComboboxPrimitive.Collection.Props) {
  return <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
}

function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
  const variantClasses = getVariantClasses('cn-combobox-empty', {})
  const classes = cn(
    'hidden w-full justify-center py-2 text-center text-sm text-muted-foreground group-data-empty/combobox-content:flex',
    className,
    variantClasses
  )

  return <ComboboxPrimitive.Empty data-slot="combobox-empty" className={classes} {...props} />
}

/**
 * Says what the list is doing while it loads, such as `Searching…` or that
 * the options could not be read. A screen reader announces a change politely.
 *
 * It answers for a list that is filled from somewhere else. `ComboboxEmpty`
 * answers a list that has finished and holds nothing, which is a different
 * state.
 *
 * Keep the element on the page. It must stay in the DOM for a screen reader
 * to announce it, so do not draw it on a condition, and do not hide it with
 * `hidden`, with `aria-hidden` or with `display: none`. Change the words
 * inside it instead. With no words it takes no room, because its padding
 * goes to zero while it is empty.
 */
function ComboboxStatus({ className, ...props }: ComboboxPrimitive.Status.Props) {
  const variantClasses = getVariantClasses('cn-combobox-status', {})
  const classes = cn(
    'px-3 py-2 text-xs font-medium text-muted-foreground empty:m-0 empty:p-0',
    className,
    variantClasses
  )

  return <ComboboxPrimitive.Status data-slot="combobox-status" className={classes} {...props} />
}

function ComboboxSeparator({ className, ...props }: ComboboxPrimitive.Separator.Props) {
  const variantClasses = getVariantClasses('cn-combobox-separator', {})
  const classes = cn('-mx-1 my-1 h-px bg-border', className, variantClasses)

  return (
    <ComboboxPrimitive.Separator data-slot="combobox-separator" className={classes} {...props} />
  )
}

function ComboboxChips({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof ComboboxPrimitive.Chips> & ComboboxPrimitive.Chips.Props) {
  const variantClasses = getVariantClasses('cn-combobox-chips', {})
  const classes = cn(
    'flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-input bg-transparent bg-clip-padding px-2.5 py-1 text-sm transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-data-[slot=combobox-chip]:px-1 dark:bg-input/30 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40',
    className,
    variantClasses
  )

  return <ComboboxPrimitive.Chips data-slot="combobox-chips" className={classes} {...props} />
}

function ComboboxChip({
  className,
  children,
  showRemove = true,
  ...props
}: ComboboxPrimitive.Chip.Props & {
  showRemove?: boolean
}) {
  const variantClasses = getVariantClasses('cn-combobox-chip', {})
  const removeVariantClasses = getVariantClasses('cn-combobox-chip-remove', {})
  const classes = cn(
    'flex h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm bg-muted px-1.5 text-xs font-medium whitespace-nowrap text-foreground has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pr-0',
    className,
    variantClasses
  )

  return (
    <ComboboxPrimitive.Chip data-slot="combobox-chip" className={classes} {...props}>
      {children}
      {showRemove && (
        <ComboboxPrimitive.ChipRemove
          render={<Button variant="ghost" size="icon-xs" />}
          className={cn('-ml-1 opacity-50 hover:opacity-100', removeVariantClasses)}
          data-slot="combobox-chip-remove"
        >
          <Icon name="close" className="pointer-events-none" />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  )
}

function ComboboxChipsInput({ className, ...props }: ComboboxPrimitive.Input.Props) {
  const variantClasses = getVariantClasses('cn-combobox-chips-input', {})
  const classes = cn('min-w-16 flex-1 outline-none', className, variantClasses)

  return <ComboboxPrimitive.Input data-slot="combobox-chip-input" className={classes} {...props} />
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null)
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxStatus,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
}
