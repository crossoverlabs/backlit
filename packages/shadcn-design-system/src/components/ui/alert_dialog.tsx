import * as React from 'react'
import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Button } from './button.tsx'

function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({ ...props }: AlertDialogPrimitive.Trigger.Props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogPortal({ ...props }: AlertDialogPrimitive.Portal.Props) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

/** The layer behind the dialog. It is the same as the layer of `Dialog`. */
function AlertDialogOverlay({ className, ...props }: AlertDialogPrimitive.Backdrop.Props) {
  const variantClasses = getVariantClasses('cn-alert-dialog-overlay', {})
  const classes = cn(
    'fixed inset-0 isolate z-50 bg-zinc-800/20 duration-100 dark:bg-black/50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
    className,
    variantClasses
  )

  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
      className={classes}
      {...props}
    />
  )
}

/**
 * The confirmation. Like `Dialog`, it is the tray of a card: the
 * `AlertDialogHeader` is the white surface, and the `AlertDialogFooter` puts
 * its buttons on the tray under it. It sits one sixth of the height from
 * the top, as a dialog does.
 */
function AlertDialogContent({
  className,
  size = 'default',
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  size?: 'default' | 'sm'
}) {
  const variantClasses = getVariantClasses('cn-alert-dialog-content', { size })
  const classes = cn(
    'group/alert-dialog-content fixed top-1/6 left-1/2 z-50 flex w-full max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col rounded-2xl bg-muted p-1.5 text-sm text-popover-foreground shadow-overlay ring-1 ring-foreground/10 duration-100 outline-none data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
    className,
    variantClasses
  )

  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        data-size={size}
        className={classes}
        {...props}
      />
    </AlertDialogPortal>
  )
}

/**
 * The white surface of the confirmation. It holds the title and the
 * description, on the left in both sizes. An `AlertDialogMedia` puts an icon
 * in front of the title, and the description then starts under the title
 * text, as in the page header.
 */
function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-header', {})
  const classes = cn(
    'group/alert-dialog-header grid gap-y-0.5 rounded-[calc(var(--radius-2xl)-6px)] bg-card p-4 shadow-surface has-data-[slot=alert-dialog-media]:grid-cols-[auto_minmax(0,1fr)] has-data-[slot=alert-dialog-media]:gap-x-2.5',
    className,
    variantClasses
  )

  return <div data-slot="alert-dialog-header" className={classes} {...props} />
}

/** The buttons, on the tray under the header. The small size gives each button half the width. */
function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-footer', {})
  const classes = cn(
    'flex flex-col-reverse gap-2 px-2 pt-2.5 pb-1 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
    className,
    variantClasses
  )

  return <div data-slot="alert-dialog-footer" className={classes} {...props} />
}

/**
 * A 20px icon in front of the title. It is muted; give it
 * `text-destructive` when the action deletes or cannot be undone.
 */
function AlertDialogMedia({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-media', {})
  const classes = cn(
    "col-start-1 row-start-1 flex h-6 items-center text-muted-foreground *:[svg:not([class*='size-'])]:size-5",
    className,
    variantClasses
  )

  return <div data-slot="alert-dialog-media" className={classes} {...props} />
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-title', {})
  const classes = cn(
    'font-heading text-base leading-6 font-semibold group-has-data-[slot=alert-dialog-media]/alert-dialog-header:col-start-2',
    className,
    variantClasses
  )

  return (
    <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={classes} {...props} />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-description', {})
  const classes = cn(
    'text-sm text-pretty text-muted-foreground group-has-data-[slot=alert-dialog-media]/alert-dialog-header:col-start-2 *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
    className,
    variantClasses
  )

  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={classes}
      {...props}
    />
  )
}

function AlertDialogAction({ className, ...props }: React.ComponentProps<typeof Button>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-action', {})
  const classes = cn(className, variantClasses)

  return <Button data-slot="alert-dialog-action" className={classes} {...props} />
}

function AlertDialogCancel({
  className,
  variant = 'ghost',
  size = 'default',
  ...props
}: AlertDialogPrimitive.Close.Props &
  Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) {
  const variantClasses = getVariantClasses('cn-alert-dialog-cancel', {
    variant,
    size,
  })
  const classes = cn(className, variantClasses)

  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      className={classes}
      render={<Button variant={variant} size={size} />}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
