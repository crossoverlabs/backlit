import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Card({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  const variantClasses = getVariantClasses('cn-card', { size })
  const classes = cn(
    'group/card flex flex-col overflow-hidden rounded-xl bg-muted/50 p-0.5 text-sm text-card-foreground ring-1 ring-foreground/10 *:[img:first-child]:rounded-t-[calc(var(--radius-xl)-2px)] *:[img:last-child]:rounded-b-[calc(var(--radius-xl)-2px)]',
    className,
    variantClasses
  )

  return <div data-slot="card" data-size={size} className={classes} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-header', {})
  const classes = cn(
    'group/card-header @container/card-header grid auto-rows-min items-start px-6 py-4 group-data-[size=sm]/card:px-4 group-data-[size=sm]/card:py-3 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-4 group-data-[size=sm]/card:[.border-b]:pb-3',
    className,
    variantClasses
  )

  return <div data-slot="card-header" className={classes} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-title', {})
  const classes = cn(
    'mb-0.5 font-heading text-sm leading-snug font-medium',
    className,
    variantClasses
  )

  return <div data-slot="card-title" className={classes} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-description', {})
  const classes = cn('text-xs text-muted-foreground', className, variantClasses)

  return <div data-slot="card-description" className={classes} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-action', {})
  const classes = cn(
    'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
    className,
    variantClasses
  )

  return <div data-slot="card-action" className={classes} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-content', {})
  const classes = cn(
    'overflow-hidden rounded-[calc(var(--radius-xl)-2px)] border bg-card px-6 py-4 group-data-[size=sm]/card:px-4 group-data-[size=sm]/card:py-3',
    className,
    variantClasses
  )

  return <div data-slot="card-content" className={classes} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-card-footer', {})
  const classes = cn(
    'flex items-center px-6 py-4 group-data-[size=sm]/card:px-4 group-data-[size=sm]/card:py-3',
    className,
    variantClasses
  )

  return <div data-slot="card-footer" className={classes} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
