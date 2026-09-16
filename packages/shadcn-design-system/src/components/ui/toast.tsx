import * as React from 'react'
import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { CheckCircleIcon, InfoIcon, WarningIcon, XCircleIcon, XIcon } from '@phosphor-icons/react'

import { Button } from './button.tsx'
import { Spinner } from './spinner.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The manager every part of the app shares. It sits outside React, so code
 * that is not a component, such as an error handler, can raise a notice.
 */
const toast = ToastPrimitive.createToastManager()

const createToastManager = ToastPrimitive.createToastManager
const useToastManager = ToastPrimitive.useToastManager

function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

function ToastPortal({ ...props }: ToastPrimitive.Portal.Props) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

function ToastViewport({ className, ...props }: ToastPrimitive.Viewport.Props) {
  const variantClasses = getVariantClasses('cn-toast-viewport', {})
  const classes = cn(
    'pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-sm outline-none sm:right-4 sm:left-auto sm:mx-0 sm:w-full',
    className,
    variantClasses
  )

  return <ToastPrimitive.Viewport data-slot="toast-viewport" className={classes} {...props} />
}

/**
 * One notice. It holds the stack: the toasts behind the front one shrink and
 * move down, and they open out when the pointer or the keyboard reaches the
 * viewport. The measurements come from the primitive as CSS variables.
 */
function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
  const variantClasses = getVariantClasses('cn-toast', { type: props.toast.type ?? null })
  const classes = cn(
    'group/toast pointer-events-auto absolute right-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 will-change-transform outline-none select-none focus-visible:ring-2 focus-visible:ring-ring',
    '[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]',
    'h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms]',
    "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
    'data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]',
    'data-limited:opacity-0 data-starting-style:[transform:translateY(150%)]',
    '[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]',
    'data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
    'data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]',
    'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
    'data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
    'data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
    'data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]',
    'data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
    'data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
    className,
    variantClasses
  )

  return <ToastPrimitive.Root data-slot="toast" className={classes} {...props} />
}

function ToastContent({ className, ...props }: ToastPrimitive.Content.Props) {
  const variantClasses = getVariantClasses('cn-toast-content', {})
  const classes = cn(
    'flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100 has-data-[slot=toast-description]:*:data-[slot=toast-icon]:mt-0.5 has-data-[slot=toast-description]:*:data-[slot=toast-icon]:self-start',
    className,
    variantClasses
  )

  return <ToastPrimitive.Content data-slot="toast-content" className={classes} {...props} />
}

/**
 * The types a toast carries.
 *
 * The primitive types its own `type` field as a plain string, so it takes any
 * word. This union names the ones the design system draws. A caller that
 * writes its value against this type gets a failure where the word is
 * written, instead of a toast with no mark.
 */
type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading'

/**
 * The mark for the toast type. The surface stays neutral, so the icon carries
 * the meaning. An unknown type draws no icon.
 */
function ToastIcon({ type }: { type: ToastType | undefined }) {
  let icon: React.ReactNode = null

  if (type === 'success') {
    icon = <CheckCircleIcon aria-hidden="true" className="text-success" />
  }

  if (type === 'info') {
    icon = <InfoIcon aria-hidden="true" className="text-info" />
  }

  if (type === 'warning') {
    icon = <WarningIcon aria-hidden="true" className="text-warning" />
  }

  if (type === 'error') {
    icon = <XCircleIcon aria-hidden="true" className="text-destructive" />
  }

  if (type === 'loading') {
    icon = <Spinner />
  }

  if (!icon) {
    return null
  }

  const variantClasses = getVariantClasses('cn-toast-icon', { type: type ?? null })
  const classes = cn(
    "shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
    variantClasses
  )

  return (
    <span data-slot="toast-icon" className={classes}>
      {icon}
    </span>
  )
}

function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
  const variantClasses = getVariantClasses('cn-toast-title', {})
  const classes = cn('text-sm font-medium', className, variantClasses)

  return <ToastPrimitive.Title data-slot="toast-title" className={classes} {...props} />
}

function ToastDescription({ className, ...props }: ToastPrimitive.Description.Props) {
  const variantClasses = getVariantClasses('cn-toast-description', {})
  const classes = cn('text-sm text-muted-foreground', className, variantClasses)

  return <ToastPrimitive.Description data-slot="toast-description" className={classes} {...props} />
}

const toastActionButton = <Button variant="outline" size="sm" />

/**
 * The button the notice offers. The primitive draws nothing when the toast
 * carries no action, so it can stay in the list.
 */
function ToastAction({
  className,
  render = toastActionButton,
  ...props
}: ToastPrimitive.Action.Props) {
  const variantClasses = getVariantClasses('cn-toast-action', {})
  const classes = cn('shrink-0', className, variantClasses)

  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      render={render}
      className={classes}
      {...props}
    />
  )
}

const toastCloseButton = <Button variant="ghost" size="icon-sm" />

function ToastClose({
  className,
  children,
  render = toastCloseButton,
  ...props
}: ToastPrimitive.Close.Props) {
  const variantClasses = getVariantClasses('cn-toast-close', {})
  const classes = cn(
    'shrink-0 text-muted-foreground hover:text-foreground',
    className,
    variantClasses
  )

  return (
    <ToastPrimitive.Close data-slot="toast-close" render={render} className={classes} {...props}>
      {children ?? (
        <>
          <XIcon />
          <span className="sr-only">Close</span>
        </>
      )}
    </ToastPrimitive.Close>
  )
}

/**
 * Draws the queue that the nearest provider holds.
 *
 * The primitive types the `type` of a toast as a plain string, so the value
 * is read as one of ours here. A word that is not one of them draws no mark,
 * which the icon answers for.
 */
function ToastList() {
  const { toasts } = useToastManager()

  return toasts.map((item) => (
    <Toast key={item.id} toast={item}>
      <ToastContent>
        <ToastIcon type={item.type as ToastType | undefined} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
        <ToastClose />
      </ToastContent>
    </Toast>
  ))
}

/**
 * Holds the queue and draws it. It goes at the root of the app, above
 * everything that can raise a notice.
 */
function Toaster({ children, toastManager = toast, ...props }: ToastPrimitive.Provider.Props) {
  return (
    <ToastProvider toastManager={toastManager} {...props}>
      {children}
      <ToastPortal>
        <ToastViewport>
          <ToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

export {
  createToastManager,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastIcon,
  Toaster,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
  useToastManager,
}
export type { ToastType }
