/*
 * @backlit/design-system
 *
 * Toast, in the coss ui idiom (https://coss.com/ui/docs/components) over the
 * Base UI toast primitive. Written here rather than copied, because the notice
 * an action leaves behind needed a surface and there was none.
 */

'use client'

import { XIcon } from 'lucide-react'
import type React from 'react'
import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils.ts'

const toastVariants = cva(
  'absolute inset-x-0 bottom-0 z-[calc(1000-var(--toast-index))] mr-0 flex w-full items-start gap-2 rounded-xl border bg-popover px-3.5 py-3 text-card-foreground text-sm shadow-lg transition-all [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+calc(min(var(--toast-index),10)*-15px)))_scale(calc(max(0,1-(var(--toast-index)*0.1))))] after:absolute after:bottom-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-[""] data-[ending-style]:opacity-0 data-[expanded]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y)))] data-[starting-style]:[transform:translateY(150%)] data-[ending-style]:[&:not([data-limited])]:[transform:translateY(150%)]',
  {
    defaultVariants: {
      tone: 'neutral',
    },
    variants: {
      tone: {
        neutral: 'border-border',
        info: 'border-info/32 bg-info/4',
        success: 'border-success/32 bg-success/4',
        warning: 'border-warning/32 bg-warning/4',
        danger: 'border-destructive/32 bg-destructive/4',
      },
    },
  }
)

/**
 * Holds the toasts for everything below it. It owns the queue, so it belongs
 * high enough that a notice outlives whatever raised it.
 */
export const ToastProvider: typeof ToastPrimitive.Provider = ToastPrimitive.Provider

/** Raises and reads toasts from the nearest provider. */
export const useToastManager: typeof ToastPrimitive.useToastManager = ToastPrimitive.useToastManager

/**
 * Draws the queue: a stack in the corner of the viewport, newest at the front,
 * each dismissible by hand and after a timeout.
 *
 * The tone rides on the toast's `type`, which is the primitive's own channel
 * for "style this one differently" — an unknown or absent one draws neutral, so
 * a caller that says nothing about tone still gets a notice.
 */
export function Toaster({
  className,
  ...props
}: ToastPrimitive.Viewport.Props): React.ReactElement {
  const { toasts } = useToastManager()

  return (
    <ToastPrimitive.Portal>
      <ToastPrimitive.Viewport
        className={cn(
          'fixed right-4 bottom-4 z-50 mx-auto flex w-[min(22rem,calc(100vw-2rem))] [--gap:0.75rem]',
          className
        )}
        data-slot="toaster"
        {...props}
      >
        {toasts.map((toast) => (
          <ToastPrimitive.Root
            className={cn(
              toastVariants({ tone: toast.type as VariantProps<typeof toastVariants>['tone'] })
            )}
            data-slot="toast"
            key={toast.id}
            toast={toast}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <ToastPrimitive.Title className="font-medium empty:hidden" data-slot="toast-title" />
              <ToastPrimitive.Description
                className="text-muted-foreground empty:hidden"
                data-slot="toast-description"
              />
            </div>
            <ToastPrimitive.Close
              aria-label="Close"
              className="-mr-1 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
              data-slot="toast-close"
            >
              <XIcon className="size-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
      </ToastPrimitive.Viewport>
    </ToastPrimitive.Portal>
  )
}

export { ToastPrimitive }
