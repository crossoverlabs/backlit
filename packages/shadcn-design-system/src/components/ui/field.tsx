import { useMemo } from 'react'
import { Field as FieldPrimitive } from '@base-ui/react/field'
import { cva, type VariantProps } from 'class-variance-authority'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Separator } from './separator.tsx'

function FieldSet({ className, ...props }: React.ComponentProps<'fieldset'>) {
  const variantClasses = getVariantClasses('cn-field-set', {})
  const classes = cn(
    'm-0 flex min-w-0 flex-col gap-4 border-0 p-0 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3',
    variantClasses,
    className
  )

  return <fieldset data-slot="field-set" className={classes} {...props} />
}

function FieldLegend({
  className,
  variant = 'legend',
  ...props
}: React.ComponentProps<'legend'> & { variant?: 'legend' | 'label' }) {
  const variantClasses = getVariantClasses('cn-field-legend', { variant })
  const classes = cn(
    'mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base',
    variantClasses,
    className
  )

  return <legend data-slot="field-legend" data-variant={variant} className={classes} {...props} />
}

const fieldGroupVariants = cva(
  'group/field-group @container/field-group has-[>[data-slot=checkbox-group]]:gap-3 *:data-[slot=field-group]:gap-4',
  {
    variants: {},
    defaultVariants: {},
  }
)

function FieldGroup({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-field-group', {})
  const classes = cn(
    fieldGroupVariants({ className }),
    variantClasses,
    'flex w-full flex-col gap-6'
  )

  return <div data-slot="field-group" className={classes} {...props} />
}

/**
 * The controls that end a form, such as its submit and clear buttons. It is
 * the last child of the form's `FieldGroup`. The buttons sit in a row at the
 * end, 8px apart, and keep their own width; the row wraps when it is narrow.
 */
function FieldActions({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-field-actions', {})
  const classes = cn('flex flex-wrap items-center justify-end gap-2', className, variantClasses)

  return <div data-slot="field-actions" className={classes} {...props} />
}

const fieldVariants = cva('group/field w-full data-[invalid=true]:text-destructive', {
  variants: {
    orientation: {
      vertical: '*:w-full [&>.sr-only]:w-auto',
      horizontal:
        'has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
      responsive:
        '*:w-full @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
  },
})

const fieldLayoutVariants = cva('flex', {
  variants: {
    orientation: {
      vertical: 'flex-col gap-2',
      horizontal: 'flex-row items-center gap-2',
      responsive:
        'flex-col gap-2 @md/field-group:flex-row @md/field-group:items-center @md/field-group:gap-2',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
  },
})

/**
 * One field: its name, its control, its description and its failure.
 *
 * It is the primitive's root, which is what ties the parts together. The
 * root holds an id for the control and gives it to the name, so a person who
 * presses the name reaches the control and a screen reader reads the two as
 * one. A control that is a Base UI part — the input, the checkbox, the
 * select, the combobox, the switch, the radio group — takes that id by
 * itself, with nothing to wire.
 *
 * The root also carries the state of the field. `invalid` marks it, and the
 * parts answer with their own `data-invalid`.
 */
function Field({
  className,
  orientation = 'vertical',
  ...props
}: Omit<FieldPrimitive.Root.Props, 'className'> &
  VariantProps<typeof fieldVariants> & { className?: string | undefined }) {
  const variantClasses = getVariantClasses('cn-field', {
    orientation: orientation ?? 'vertical',
  })
  const classes = cn(
    fieldVariants({ orientation }),
    variantClasses,
    fieldLayoutVariants({ orientation }),
    className
  )

  return (
    <FieldPrimitive.Root
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={classes}
      {...props}
    />
  )
}

function FieldContent({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-field-content', {})
  const classes = cn(
    'group/field-content flex flex-1 flex-col gap-0.5 leading-snug',
    variantClasses,
    className
  )

  return <div data-slot="field-content" className={classes} {...props} />
}

/**
 * The name of the field.
 *
 * It draws a `label` that names the control of the field. The root supplies
 * the tie, so nothing here takes an `htmlFor`.
 */
function FieldLabel({
  className,
  ...props
}: Omit<FieldPrimitive.Label.Props, 'className'> & { className?: string | undefined }) {
  const variantClasses = getVariantClasses('cn-field-label', {})
  const classes = cn(
    'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
    'group/field-label peer/field-label w-fit leading-snug group-data-[disabled=true]/field:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10',
    'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col',
    variantClasses,
    className
  )

  return <FieldPrimitive.Label data-slot="field-label" className={classes} {...props} />
}

function FieldTitle({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-field-title', {})
  const classes = cn(
    'flex w-fit items-center gap-2 text-sm font-medium group-data-[disabled=true]/field:opacity-50',
    variantClasses,
    className
  )

  return <div data-slot="field-label" className={classes} {...props} />
}

/**
 * What the field says about itself before it is filled. The root ties it to
 * the control, so a screen reader reads it with the name.
 */
function FieldDescription({
  className,
  ...props
}: Omit<FieldPrimitive.Description.Props, 'className'> & { className?: string | undefined }) {
  const variantClasses = getVariantClasses('cn-field-description', {})
  const classes = cn(
    'text-left text-xs leading-normal font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5',
    'last:mt-0 [[data-slot=field-set]_>&]:nth-last-2:-mt-1',
    '[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
    variantClasses,
    className
  )

  return <FieldPrimitive.Description data-slot="field-description" className={classes} {...props} />
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  children?: React.ReactNode
}) {
  const variantClasses = getVariantClasses('cn-field-separator', {})
  const classes = cn(
    'relative -my-2 h-5 text-xs group-data-[variant=outline]/field-group:-mb-2',
    variantClasses,
    className
  )

  const hasContent = Boolean(children)

  return (
    <div data-slot="field-separator" data-content={hasContent} className={classes} {...props}>
      <Separator className="absolute inset-0 top-1/2" />
      {hasContent ? (
        <span
          className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      ) : null}
    </div>
  )
}

/**
 * What the field says when it is wrong.
 *
 * `match` is the primitive's: give it `true` to show the failure whatever
 * the browser thinks, which is what a form library does when it holds the
 * state itself.
 *
 * `errors` is ours. It takes the failures as a form library reports them,
 * drops the repeated ones, and draws one line for one failure or a list for
 * several. Words given as children win over it.
 */
function FieldError({
  className,
  children,
  errors,
  match = true,
  ...props
}: Omit<FieldPrimitive.Error.Props, 'className' | 'children'> & {
  className?: string | undefined
  children?: React.ReactNode
  errors?: Array<{ message?: string } | undefined>
}) {
  const variantClasses = getVariantClasses('cn-field-error', {})

  const content = useMemo(() => {
    if (children) {
      return children
    }

    if (!errors?.length) {
      return null
    }

    const messages = [
      ...new Set(
        errors
          .map((error) => error?.message)
          .filter((message): message is string => Boolean(message))
      ),
    ]

    if (messages.length === 0) {
      return null
    }

    if (messages.length === 1) {
      return messages[0]
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    )
  }, [children, errors])

  if (!content) {
    return null
  }

  const classes = cn('text-xs font-normal text-destructive', variantClasses, className)

  return (
    <FieldPrimitive.Error match={match} data-slot="field-error" className={classes} {...props}>
      {content}
    </FieldPrimitive.Error>
  )
}

export {
  Field,
  FieldActions,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldTitle,
}
