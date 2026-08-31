import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-4 py-4 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "border-destructive/30 bg-destructive/4 text-card-foreground dark:border-destructive/30 dark:bg-destructive/4 *:[svg]:text-destructive dark:*:[svg]:text-destructive",
        success:
          "border-success/30 bg-success/4 text-card-foreground dark:border-success/30 dark:bg-success/4 *:[svg]:text-success dark:*:[svg]:text-success",
        warning:
          "border-warning/30 bg-warning/4 text-card-foreground dark:border-warning/30 dark:bg-warning/4 *:[svg]:text-warning dark:*:[svg]:text-warning",
        info: "border-info/30 bg-info/4 text-card-foreground dark:border-info/30 dark:bg-info/4 *:[svg]:text-info dark:*:[svg]:text-info",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  const variantClasses = getVariantClasses("cn-alert", { variant })
  const classes = cn(alertVariants({ variant }), className, variantClasses)

  return (
    <div data-slot="alert" role="alert" className={classes} {...props} />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-alert-title", {})
  const classes = cn(
    "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
    className,
    variantClasses
  )

  return (
    <div data-slot="alert-title" className={classes} {...props} />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-alert-description", {})
  const classes = cn(
    "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
    className,
    variantClasses
  )

  return (
    <div data-slot="alert-description" className={classes} {...props} />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  const variantClasses = getVariantClasses("cn-alert-action", {})
  const classes = cn("absolute top-4 right-4", className, variantClasses)

  return (
    <div data-slot="alert-action" className={classes} {...props} />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
