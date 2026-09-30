import * as React from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The fields of one record, as labels and values.
 *
 * The parts:
 *
 * - `DescriptionListItem`: one field, a label and a value.
 * - `DescriptionListGroup`: fields that sit side by side, for example a first
 *   and a last name. The fields share the row in columns of at least 10rem,
 *   as in a `Grid` of the `sm` size, and go one under another when the row is
 *   too narrow. A field in a group always puts its label above its value.
 * - `DescriptionListLabel`: the name of the field.
 * - `DescriptionListHint`: a line of help under the label.
 * - `DescriptionListValue`: the value. An empty value shows a dash, so an
 *   empty field reads as empty and does not disappear.
 * - `DescriptionListValueTitle` and `DescriptionListValueDescription`: a
 *   value of two lines, such as a name above an email.
 * - `DescriptionListValueMedia`: a value that starts with an avatar, a
 *   thumbnail or an icon, beside a title and a description.
 *
 * The list looks the same in every place. Only its width changes it: from
 * 28rem, a field puts its label in a column at the start and its value beside
 * it; below 28rem, the label is above the value. The label column is one
 * third of the list, at most 12rem. Values align to the start, so a long value
 * reads from the same edge as a short one.
 *
 * An item with `stacked` always puts its label above its value, for a value
 * of long text that needs the full width.
 *
 * When a list has a group, every field in the list puts its label above its
 * value. The fields in a group are stacked, so a label column in the other
 * rows would give the list a second alignment.
 *
 * A line separates the rows. The list draws no surface: a panel or a section
 * holds it.
 */
function DescriptionList({ className, ...props }: React.ComponentProps<'dl'>) {
  const variantClasses = getVariantClasses('cn-description-list', {})
  const classes = cn(
    '@container/description-list flex flex-col divide-y divide-border text-sm',
    className,
    variantClasses
  )

  return <dl data-slot="description-list" className={classes} {...props} />
}

function DescriptionListItem({
  className,
  stacked = false,
  ...props
}: React.ComponentProps<'div'> & { stacked?: boolean }) {
  const variantClasses = getVariantClasses('cn-description-list-item', {
    stacked: stacked ? 'true' : 'false',
  })
  const classes = cn(
    'grid min-w-0 grid-cols-1 items-baseline gap-1 py-3 first:pt-0 last:pb-0',
    !stacked &&
      '@md/description-list:grid-cols-[min(33%,12rem)_minmax(0,1fr)] @md/description-list:gap-x-6',
    '[[data-slot=description-list-group]>&]:grid-cols-1 [[data-slot=description-list-group]>&]:py-0 [[data-slot=description-list]:has(>[data-slot=description-list-group])>&]:grid-cols-1',
    className,
    variantClasses
  )

  return (
    <div
      data-slot="description-list-item"
      data-stacked={stacked || undefined}
      className={classes}
      {...props}
    />
  )
}

function DescriptionListGroup({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-description-list-group', {})
  const classes = cn(
    'grid grid-cols-[repeat(auto-fit,minmax(min(10rem,100%),1fr))] gap-x-6 gap-y-3 py-3 first:pt-0 last:pb-0',
    className,
    variantClasses
  )

  return <div data-slot="description-list-group" className={classes} {...props} />
}

function DescriptionListLabel({ className, ...props }: React.ComponentProps<'dt'>) {
  const variantClasses = getVariantClasses('cn-description-list-label', {})
  const classes = cn('min-w-0 text-muted-foreground', className, variantClasses)

  return <dt data-slot="description-list-label" className={classes} {...props} />
}

function DescriptionListHint({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-description-list-hint', {})
  const classes = cn('block text-xs text-muted-foreground/80', className, variantClasses)

  return <span data-slot="description-list-hint" className={classes} {...props} />
}

function DescriptionListValue({ className, ...props }: React.ComponentProps<'dd'>) {
  const variantClasses = getVariantClasses('cn-description-list-value', {})
  const classes = cn(
    'min-w-0 wrap-anywhere text-foreground empty:before:text-muted-foreground empty:before:content-["—"]',
    className,
    variantClasses
  )

  return <dd data-slot="description-list-value" className={classes} {...props} />
}

/**
 * The first line of a value that holds two lines, such as the name of a
 * person above their email. It is the text of the value in medium weight.
 *
 * Give it `render={<a href="…" />}` when it opens the record. The link keeps
 * the colour of the text and is underlined on hover.
 */
function DescriptionListValueTitle({
  className,
  render,
  ...props
}: useRender.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-description-list-value-title', {})
  return useRender({
    defaultTagName: 'div',
    props: mergeProps<'div'>(
      {
        className: cn(
          'block font-medium text-foreground [a]:hover:underline',
          className,
          variantClasses
        ),
      },
      props
    ),
    render,
    state: {
      slot: 'description-list-value-title',
    },
  })
}

/** A muted line under a `DescriptionListValueTitle`, such as an email or an id. */
function DescriptionListValueDescription({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-description-list-value-description', {})
  const classes = cn('text-xs text-muted-foreground', className, variantClasses)

  return <div data-slot="description-list-value-description" className={classes} {...props} />
}

/**
 * A value that starts with a visual, such as the avatar of a person, a
 * thumbnail or an icon, beside a `DescriptionListValueTitle` and an optional
 * `DescriptionListValueDescription`. The visual is centred on the two lines.
 */
function DescriptionListValueMedia({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-description-list-value-media', {})
  const classes = cn(
    'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 [&>:first-child]:row-span-2 [&>:not(:first-child)]:col-start-2',
    className,
    variantClasses
  )

  return <div data-slot="description-list-value-media" className={classes} {...props} />
}

export {
  DescriptionList,
  DescriptionListGroup,
  DescriptionListHint,
  DescriptionListItem,
  DescriptionListLabel,
  DescriptionListValue,
  DescriptionListValueDescription,
  DescriptionListValueMedia,
  DescriptionListValueTitle,
}
