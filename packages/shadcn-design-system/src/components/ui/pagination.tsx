import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Button } from './button.tsx'
import { Icon } from '../../icons/registry.tsx'

function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  const variantClasses = getVariantClasses('cn-pagination', {})
  const classes = cn('mx-auto flex w-full justify-center', className, variantClasses)

  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={classes}
      {...props}
    />
  )
}

function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  const variantClasses = getVariantClasses('cn-pagination-content', {})
  const classes = cn('flex items-center gap-0.5', className, variantClasses)

  return <ul data-slot="pagination-content" className={classes} {...props} />
}

function PaginationItem({ className, ...props }: React.ComponentProps<'li'>) {
  const variantClasses = getVariantClasses('cn-pagination-item', {})
  const classes = cn(className, variantClasses)

  return <li data-slot="pagination-item" className={classes} {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, 'size' | 'variant'> &
  React.ComponentProps<'a'>

/**
 * One page to go to. A number takes the outline only while it is the current
 * page. `variant` overrides that, for a control which has no current state of
 * its own and must still be seen.
 *
 * The square is the smallest size of a link. A long page number, such as
 * "1,524,761", makes the link wider, so the number stays inside it.
 */
function PaginationLink({
  className,
  isActive,
  size = 'icon',
  variant: given,
  ...props
}: PaginationLinkProps) {
  const variant = given ?? (isActive ? 'outline' : 'ghost')
  const variantClasses = getVariantClasses('cn-pagination-link', { variant, size })
  const classes = cn(
    size === 'icon' && 'w-auto min-w-9 px-2 tabular-nums sm:w-auto sm:min-w-8',
    className,
    variantClasses
  )

  return (
    <Button
      variant={variant}
      size={size}
      className={classes}
      nativeButton={false}
      render={
        <a
          aria-current={isActive ? 'page' : undefined}
          data-slot="pagination-link"
          data-active={isActive}
          {...props}
        />
      }
    />
  )
}

/**
 * The step back. It draws in the same square as a number, and the caret alone
 * says which way it goes, so the row reads as one set of controls. The name it
 * carries is for a screen reader, which has no caret to read.
 *
 * It keeps the outline at all times. A number takes the outline to say it is
 * the page you are on; a step has no such state, so without the outline there
 * would be nothing to show it is a control.
 */
function PaginationPrevious({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      variant="outline"
      className={className}
      {...props}
    >
      <Icon name="caret-left" />
    </PaginationLink>
  )
}

/** The step forward. It draws as `PaginationPrevious` does, the other way. */
function PaginationNext({ className, ...props }: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink aria-label="Go to next page" variant="outline" className={className} {...props}>
      <Icon name="caret-right" />
    </PaginationLink>
  )
}

function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-pagination-ellipsis', {})
  const classes = cn(
    "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <span aria-hidden data-slot="pagination-ellipsis" className={classes} {...props}>
      <Icon name="more" />
      <span className="sr-only">More pages</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
