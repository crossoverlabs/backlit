import * as React from "react"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CaretLeftIcon, CaretRightIcon, DotsThreeIcon } from "@phosphor-icons/react"

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  const variantClasses = getVariantClasses("cn-pagination", {})
  const classes = cn("mx-auto flex w-full justify-center", className, variantClasses)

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

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  const variantClasses = getVariantClasses("cn-pagination-content", {})
  const classes = cn("flex items-center gap-0.5", className, variantClasses)

  return (
    <ul data-slot="pagination-content" className={classes} {...props} />
  )
}

function PaginationItem({ className, ...props }: React.ComponentProps<"li">) {
  const variantClasses = getVariantClasses("cn-pagination-item", {})
  const classes = cn(className, variantClasses)

  return <li data-slot="pagination-item" className={classes} {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"a">

function PaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps) {
  const variant = isActive ? "outline" : "ghost"
  const variantClasses = getVariantClasses("cn-pagination-link", { variant, size })
  const classes = cn(className, variantClasses)

  return (
    <Button
      variant={variant}
      size={size}
      className={classes}
      nativeButton={false}
      render={
        <a
          aria-current={isActive ? "page" : undefined}
          data-slot="pagination-link"
          data-active={isActive}
          {...props}
        />
      }
    />
  )
}

function PaginationPrevious({
  className,
  text = "Previous",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="default"
      className={cn("pl-1.5!", className)}
      {...props}
    >
      <CaretLeftIcon data-icon="inline-start" />
      <span className="hidden sm:block">{text}</span>
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  text = "Next",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Go to next page"
      size="default"
      className={cn("pr-1.5!", className)}
      {...props}
    >
      <span className="hidden sm:block">{text}</span>
      <CaretRightIcon data-icon="inline-end" />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const variantClasses = getVariantClasses("cn-pagination-ellipsis", {})
  const classes = cn(
    "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
    className,
    variantClasses
  )

  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={classes}
      {...props}
    >
      <DotsThreeIcon />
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
