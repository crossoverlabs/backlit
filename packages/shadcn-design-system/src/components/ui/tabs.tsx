import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { cva, type VariantProps } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

function Tabs({ className, orientation = 'horizontal', ...props }: TabsPrimitive.Root.Props) {
  const variantClasses = getVariantClasses('cn-tabs', { orientation })
  const classes = cn(
    'group/tabs flex gap-2 data-horizontal:flex-col data-horizontal:gap-6',
    className,
    variantClasses
  )

  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[1px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-horizontal/tabs:w-full group-data-horizontal/tabs:justify-start group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'gap-2 group-data-vertical/tabs:gap-2',
        line: 'gap-5 bg-transparent group-data-horizontal/tabs:border-b group-data-vertical/tabs:gap-2 group-data-vertical/tabs:border-r',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

function TabsList({
  className,
  variant = 'default',
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  const variantClasses = getVariantClasses('cn-tabs-list', { variant })
  const classes = cn(tabsListVariants({ variant, className }), variantClasses)

  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={classes}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  const variantClasses = getVariantClasses('cn-tabs-trigger', {})
  const classes = cn(
    "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-horizontal/tabs:flex-none group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start group-data-vertical/tabs:px-2 hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:border-input group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    'group-data-[variant=line]/tabs-list:bg-transparent group-data-horizontal/tabs:group-data-[variant=line]/tabs-list:px-0 group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent',
    'data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground',
    'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-vertical/tabs:group-data-[variant=line]/tabs-list:after:-right-[3px] group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
    className,
    variantClasses
  )

  return <TabsPrimitive.Tab data-slot="tabs-trigger" className={classes} {...props} />
}

/**
 * The panel of a tab. It starts 24px below the tab list, and it stacks its
 * children 16px apart, as a column of the page does.
 */
function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  const variantClasses = getVariantClasses('cn-tabs-content', {})
  const classes = cn(
    'flex min-w-0 flex-1 flex-col gap-4 text-sm outline-none',
    className,
    variantClasses
  )

  return <TabsPrimitive.Panel data-slot="tabs-content" className={classes} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
