import * as React from 'react'
import { Dialog as SheetPrimitive } from '@base-ui/react/dialog'
import { Button } from './button.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

/** The layer behind the sheet. It is the same as the layer of `Dialog`. */
function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  const variantClasses = getVariantClasses('cn-sheet-overlay', {})
  const classes = cn(
    'fixed inset-0 z-50 bg-zinc-800/20 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/50',
    className,
    variantClasses
  )

  return <SheetPrimitive.Backdrop data-slot="sheet-overlay" className={classes} {...props} />
}

/**
 * A panel that slides in from an edge of the screen, like the stack of
 * Statamic. It floats 8px from the edges, with round corners, so it reads as
 * a layer over the page and not as a part of the page.
 *
 * It holds a `SheetHeader`, a `SheetBody` that scrolls, and a `SheetFooter`.
 * The header and the footer stay in place.
 *
 * The close button sits in the corner, in line with the title. The header
 * does not scroll, so the button never covers the content. It is a child of
 * the popup, so a part that hides it can reach it with `[&>button]`.
 */
function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: 'top' | 'right' | 'bottom' | 'left'
  showCloseButton?: boolean
}) {
  const variantClasses = getVariantClasses('cn-sheet-content', { side })
  const classes = cn(
    'group/sheet-content fixed z-50 flex flex-col overflow-hidden rounded-xl bg-card text-sm text-popover-foreground shadow-overlay ring-1 ring-foreground/10 transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-2 data-[side=bottom]:bottom-2 data-[side=bottom]:max-h-[calc(100dvh-1rem)] data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-2 data-[side=left]:left-1.5 data-[side=left]:w-3/4 data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-2 data-[side=right]:right-1.5 data-[side=right]:w-3/4 data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-2 data-[side=top]:top-2 data-[side=top]:max-h-[calc(100dvh-1rem)] data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm',
    className,
    variantClasses
  )

  const closeVariantClasses = getVariantClasses('cn-sheet-close-button', {})

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        data-close-button={showCloseButton ? '' : undefined}
        className={classes}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className={cn('absolute top-2.5 right-3', closeVariantClasses)}
                size="icon-sm"
              />
            }
          >
            <Icon name="close" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

/** The title and the description, above a line. It keeps space for the close button. */
function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-sheet-header', {})
  const classes = cn(
    'flex shrink-0 flex-col gap-0.5 border-b px-5 py-3 group-data-close-button/sheet-content:pe-12',
    className,
    variantClasses
  )

  return <div data-slot="sheet-header" className={classes} {...props} />
}

/** The content of the sheet. It scrolls between the header and the footer. */
function SheetBody({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-sheet-body', {})
  const classes = cn('min-h-0 flex-1 overflow-y-auto px-5 py-4', className, variantClasses)

  return <div data-slot="sheet-body" className={classes} {...props} />
}

/**
 * The buttons of the sheet, on a muted band with a line above it. They sit
 * at the end, and on a narrow screen they stack with the first button at the
 * bottom, as in `DialogFooter`.
 */
function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-sheet-footer', {})
  const classes = cn(
    'mt-auto flex shrink-0 flex-col-reverse gap-2 border-t bg-muted px-5 py-3 sm:flex-row sm:items-center sm:justify-end',
    className,
    variantClasses
  )

  return <div data-slot="sheet-footer" className={classes} {...props} />
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  const variantClasses = getVariantClasses('cn-sheet-title', {})
  const classes = cn(
    'font-heading text-base leading-6 font-semibold text-foreground',
    className,
    variantClasses
  )

  return <SheetPrimitive.Title data-slot="sheet-title" className={classes} {...props} />
}

function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  const variantClasses = getVariantClasses('cn-sheet-description', {})
  const classes = cn('text-sm text-muted-foreground', className, variantClasses)

  return <SheetPrimitive.Description data-slot="sheet-description" className={classes} {...props} />
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
