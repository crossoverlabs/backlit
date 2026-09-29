import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Spinner } from './spinner.tsx'

/* An outline button sits on the page like a control, so it takes the control
   shadow. A filled button takes the primary shadow, a top and a bottom edge
   and a short drop. A pressed or disabled button has no shadow, so a press
   reads as a push into the page.

   A filled button paints its fill under its transparent border. If the fill
   stops at the border, a line of the page shows between the fill and the
   drop of the shadow. */
const buttonShadow = 'shadow-control [:disabled,:active,[data-pressed]]:shadow-none'

const filledButtonShadow = 'shadow-primary [:disabled,:active,[data-pressed]]:shadow-none'

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border text-base font-medium whitespace-nowrap transition-shadow outline-none before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 data-loading:cursor-progress data-loading:text-transparent data-loading:select-none sm:text-sm dark:aria-invalid:ring-destructive/40 pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        'default': cn(
          'border-transparent bg-primary text-primary-foreground hover:bg-primary/90 data-pressed:bg-primary/90 *:data-[slot=button-loading-indicator]:text-primary-foreground',
          filledButtonShadow
        ),
        'outline': cn(
          'border-input bg-popover text-foreground hover:bg-muted/50 data-pressed:bg-muted/50 *:data-[slot=button-loading-indicator]:text-foreground dark:bg-input/32 dark:hover:bg-input/64 dark:data-pressed:bg-input/64 not-dark:bg-clip-padding',
          buttonShadow
        ),
        'secondary':
          'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 data-pressed:bg-secondary/80 *:data-[slot=button-loading-indicator]:text-secondary-foreground not-dark:bg-clip-padding',
        'primary': cn(
          'border-transparent bg-accent text-accent-foreground hover:bg-accent/90 data-pressed:bg-accent/80 *:data-[slot=button-loading-indicator]:text-accent-foreground',
          filledButtonShadow
        ),
        'ghost':
          'border-transparent bg-transparent text-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground data-pressed:bg-muted *:data-[slot=button-loading-indicator]:text-foreground dark:hover:bg-muted/50',
        'destructive-outline': cn(
          'border-input bg-popover text-destructive-foreground hover:border-destructive/32 hover:bg-destructive/4 data-pressed:border-destructive/32 data-pressed:bg-destructive/4 *:data-[slot=button-loading-indicator]:text-destructive-foreground dark:bg-input/32 dark:hover:bg-destructive/12 dark:data-pressed:bg-destructive/12 not-dark:bg-clip-padding',
          buttonShadow
        ),
        'destructive':
          'border-destructive bg-destructive text-white shadow-xs shadow-destructive/24 not-disabled:inset-shadow-[0_1px_--theme(--color-white/16%)] hover:border-destructive hover:bg-destructive/90 hover:text-white data-pressed:border-destructive data-pressed:bg-destructive/90 *:data-[slot=button-loading-indicator]:text-white [:active,[data-pressed]]:inset-shadow-[0_1px_--theme(--color-black/8%)] [:disabled,:active,[data-pressed]]:shadow-none',
        'link':
          'border-transparent bg-transparent text-primary underline-offset-4 hover:underline *:data-[slot=button-loading-indicator]:text-primary',
      },
      size: {
        'default':
          'h-9 px-[calc(--spacing(3)-1px)] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 sm:h-8',
        'xs': "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 sm:text-xs [&_svg:not([class*='size-'])]:size-3",
        'sm': "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        'lg': 'h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
        'icon': 'size-9 sm:size-8',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm':
          'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /**
     * Puts the spinner in the middle of the button and hides the label. The
     * button keeps the focus and gets `aria-disabled`, so the screen reader
     * can report the state. The primitive stops the click and the keys.
     */
    loading?: boolean
  }

function Button({
  className,
  variant = 'default',
  size = 'default',
  loading = false,
  disabled = false,
  focusableWhenDisabled = false,
  children,
  ...props
}: ButtonProps) {
  const variantClasses = getVariantClasses('cn-button', { variant, size })
  const classes = cn(buttonVariants({ variant, size }), className, variantClasses)

  return (
    <ButtonPrimitive
      data-slot="button"
      data-loading={loading ? '' : undefined}
      className={classes}
      disabled={loading || disabled}
      focusableWhenDisabled={loading || focusableWhenDisabled}
      {...props}
    >
      {children}
      {loading ? (
        <Spinner data-slot="button-loading-indicator" className="pointer-events-none absolute" />
      ) : null}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
