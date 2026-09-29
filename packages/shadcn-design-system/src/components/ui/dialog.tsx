import * as React from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { Button } from './button.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

/**
 * The layer behind a dialog. It tints the page grey and does not blur it, so
 * the page stays readable behind the dialog.
 */
function DialogOverlay({ className, ...props }: DialogPrimitive.Backdrop.Props) {
  const variantClasses = getVariantClasses('cn-dialog-overlay', {})
  const classes = cn(
    'fixed inset-0 isolate z-50 bg-zinc-800/20 duration-100 dark:bg-black/50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
    className,
    variantClasses
  )

  return <DialogPrimitive.Backdrop data-slot="dialog-overlay" className={classes} {...props} />
}

/**
 * The dialog. It is the tray of a card: a grey frame that holds a
 * `DialogPanel` and, under it, a `DialogFooter`. The panel is the white
 * surface with the header and the content, and the footer puts its buttons
 * on the tray.
 *
 * It sits one sixth of the height from the top, not in the middle, so a
 * longer form grows down and the title does not move.
 *
 * The close button sits in the `DialogHeader`, beside the title, and it
 * scrolls away with the header. Escape and a click on the backdrop still
 * close the dialog, and the footer stays in view. `showCloseButton` hides
 * the button.
 */
function DialogContent({
  className,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dialog-content', {})
  const classes = cn(
    'group/dialog-content fixed top-1/6 left-1/2 z-50 flex max-h-[calc(100dvh*5/6-1rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col rounded-2xl bg-muted p-1.5 text-sm text-popover-foreground shadow-overlay ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    className,
    variantClasses
  )

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-close-button={showCloseButton ? '' : undefined}
        className={classes}
        {...props}
      />
    </DialogPortal>
  )
}

/**
 * The white surface of the dialog. It holds the `DialogHeader` and the
 * content, and it scrolls when the content is taller than the screen, so the
 * footer stays in view.
 */
function DialogPanel({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-dialog-panel', {})
  const classes = cn(
    'flex min-h-0 flex-col gap-4 overflow-y-auto rounded-[calc(var(--radius-2xl)-6px)] bg-card p-4 shadow-surface',
    className,
    variantClasses
  )

  return <div data-slot="dialog-panel" className={classes} {...props} />
}

/**
 * The title and the description, and the close button in the corner. The
 * space under the header puts 24px between the description and the content.
 */
function DialogHeader({ className, children, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-dialog-header', {})
  const classes = cn(
    'relative flex flex-col gap-0.5 pb-2 group-data-close-button/dialog-content:pe-8',
    className,
    variantClasses
  )
  const closeVariantClasses = getVariantClasses('cn-dialog-close-button', {})

  return (
    <div data-slot="dialog-header" className={classes} {...props}>
      {children}
      <DialogPrimitive.Close
        data-slot="dialog-close"
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn(
              'absolute -top-0.5 -right-1.5 group-not-data-close-button/dialog-content:hidden',
              closeVariantClasses
            )}
          />
        }
      >
        <Icon name="close" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </div>
  )
}

/**
 * The buttons of the dialog, on the tray under the panel. They sit at the
 * end, and on a narrow screen they stack with the first button at the
 * bottom.
 */
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean
}) {
  const variantClasses = getVariantClasses('cn-dialog-footer', {})
  const classes = cn(
    'flex shrink-0 flex-col-reverse gap-2 px-2 pt-2.5 pb-1 sm:flex-row sm:justify-end',
    className,
    variantClasses
  )

  return (
    <div data-slot="dialog-footer" className={classes} {...props}>
      {children}
      {showCloseButton && <DialogClose render={<Button variant="ghost" />}>Close</DialogClose>}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  const variantClasses = getVariantClasses('cn-dialog-title', {})
  const classes = cn('font-heading text-base leading-6 font-semibold', className, variantClasses)

  return <DialogPrimitive.Title data-slot="dialog-title" className={classes} {...props} />
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  const variantClasses = getVariantClasses('cn-dialog-description', {})
  const classes = cn(
    'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
    className,
    variantClasses
  )

  return (
    <DialogPrimitive.Description data-slot="dialog-description" className={classes} {...props} />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPanel,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
