import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { CaretRightIcon, DotsThreeIcon } from "@phosphor-icons/react"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
  const variantClasses = getVariantClasses("cn-breadcrumb", {})
  const classes = cn(className, variantClasses)

  return (
    <nav
      aria-label="breadcrumb"
      data-slot="breadcrumb"
      className={classes}
      {...props}
    />
  )
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-list", {})
  const classes = cn(
    "flex flex-wrap items-center gap-1.5 text-sm wrap-break-word text-muted-foreground",
    className,
    variantClasses
  )

  return (
    <ol
      data-slot="breadcrumb-list"
      className={classes}
      {...props}
    />
  )
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-item", {})
  const classes = cn(
    "inline-flex items-center gap-1",
    className,
    variantClasses
  )

  return (
    <li
      data-slot="breadcrumb-item"
      className={classes}
      {...props}
    />
  )
}

function BreadcrumbLink({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-link", {})

  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "transition-colors hover:text-foreground",
          className,
          variantClasses
        ),
      },
      props
    ),
    render,
    state: {
      slot: "breadcrumb-link",
    },
  })
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-page", {})
  const classes = cn(
    "font-normal text-foreground",
    className,
    variantClasses
  )

  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={classes}
      {...props}
    />
  )
}

function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-separator", {})
  const classes = cn("[&>svg]:size-3.5", className, variantClasses)

  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={classes}
      {...props}
    >
      {children ?? <CaretRightIcon />}
    </li>
  )
}

function BreadcrumbEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const variantClasses = getVariantClasses("cn-breadcrumb-ellipsis", {})
  const classes = cn(
    "flex size-5 items-center justify-center [&>svg]:size-4",
    className,
    variantClasses
  )

  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={classes}
      {...props}
    >
      <DotsThreeIcon />
      <span className="sr-only">More</span>
    </span>
  )
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}
