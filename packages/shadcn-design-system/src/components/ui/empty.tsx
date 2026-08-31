import { cva, type VariantProps } from "class-variance-authority"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

function Empty({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-empty", {})
  const classes = cn(
    "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance",
    className,
    variantClasses
  )

  return <div data-slot="empty" className={classes} {...props} />
}

function EmptyHeader({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-empty-header", {})
  const classes = cn(
    "flex max-w-sm flex-col items-center gap-2",
    className,
    variantClasses
  )

  return <div data-slot="empty-header" className={classes} {...props} />
}

const emptyMediaVariants = cva(
  "mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function EmptyMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) {
  const variantClasses = getVariantClasses("cn-empty-media", { variant })
  const classes = cn(emptyMediaVariants({ variant }), className, variantClasses)

  return (
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={classes}
      {...props}
    />
  )
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-empty-title", {})
  const classes = cn(
    "font-heading text-base font-medium tracking-tight",
    className,
    variantClasses
  )

  return <div data-slot="empty-title" className={classes} {...props} />
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
  const variantClasses = getVariantClasses("cn-empty-description", {})
  const classes = cn(
    "text-sm text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
    className,
    variantClasses
  )

  return <div data-slot="empty-description" className={classes} {...props} />
}

function EmptyContent({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-empty-content", {})
  const classes = cn(
    "flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance",
    className,
    variantClasses
  )

  return <div data-slot="empty-content" className={classes} {...props} />
}

export {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
}
