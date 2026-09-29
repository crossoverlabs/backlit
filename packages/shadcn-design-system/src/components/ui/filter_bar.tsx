import * as React from 'react'
import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'

import { Button } from './button.tsx'
import { Icon } from '../../icons/registry.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * The row of filters above a table or a list. It holds the `FilterPeriod`
 * first, then one `FilterPill` for each filter, then `FilterClearAll` when a
 * filter is applied. The row wraps when the pills do not fit.
 */
function FilterBar({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-filter-bar', {})
  const classes = cn('flex flex-wrap items-center gap-2', className, variantClasses)

  return <div data-slot="filter-bar" className={classes} {...props} />
}

/**
 * One filter in the row. An empty pill has a dashed border and a plus sign,
 * so it reads as a place to add a value. An applied pill sits on the page
 * like a control and shows the value, and it can hold a `FilterPillClear`.
 *
 * The pill draws the frame only. The `FilterPillTrigger` inside it opens the
 * control of the filter (give it to a `PopoverTrigger` as `render`). A
 * toggle filter holds a `FilterPillCheckbox` in its place.
 */
function FilterPill({
  className,
  applied = false,
  ...props
}: React.ComponentProps<'span'> & { applied?: boolean }) {
  const variantClasses = getVariantClasses('cn-filter-pill', { applied: String(applied) })
  const classes = cn(
    'group/filter-pill relative inline-flex h-7 max-w-85 items-center rounded-lg text-[0.8rem] whitespace-nowrap',
    applied
      ? 'bg-card pe-0.5 text-foreground shadow-surface'
      : 'border border-dashed border-input text-muted-foreground hover:border-foreground/24 hover:text-foreground has-data-popup-open:border-foreground/24 has-data-popup-open:text-foreground',
    className,
    variantClasses
  )

  return (
    <span
      data-slot="filter-pill"
      data-applied={applied ? '' : undefined}
      className={classes}
      {...props}
    />
  )
}

/** The button in the pill. It shows a plus sign while the filter is empty. */
function FilterPillTrigger({ className, children, ...props }: ButtonPrimitive.Props) {
  const variantClasses = getVariantClasses('cn-filter-pill-trigger', {})
  const classes = cn(
    'inline-flex h-full min-w-0 cursor-pointer items-center gap-1 rounded-[calc(var(--radius-lg)-1px)] ps-2 pe-2.5 outline-none group-data-applied/filter-pill:ps-2.5 group-data-applied/filter-pill:pe-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
    className,
    variantClasses
  )

  return (
    <ButtonPrimitive data-slot="filter-pill-trigger" className={classes} {...props}>
      <Icon name="add" className="size-3.5 shrink-0 group-data-applied/filter-pill:hidden" />
      {children}
    </ButtonPrimitive>
  )
}

/**
 * The control of a toggle filter. The pill holds it in place of a trigger,
 * and a click sets or clears the filter, so there is no popover and no
 * `FilterPillClear`. It shows a box that is empty or checked, so the state
 * reads the same as a checkbox in a form.
 *
 * Give the pill `applied` when the box is checked. The text of the checkbox
 * is its accessible name.
 */
function FilterPillCheckbox({ className, children, ...props }: CheckboxPrimitive.Root.Props) {
  const variantClasses = getVariantClasses('cn-filter-pill-checkbox', {})
  const classes = cn(
    'group/filter-pill-checkbox inline-flex h-full min-w-0 cursor-pointer items-center gap-1.5 rounded-[calc(var(--radius-lg)-1px)] ps-2 pe-2.5 outline-none select-none group-data-applied/filter-pill:pe-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
    className,
    variantClasses
  )

  return (
    <CheckboxPrimitive.Root data-slot="filter-pill-checkbox" className={classes} {...props}>
      <span
        data-slot="filter-pill-checkbox-box"
        className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border border-input group-data-checked/filter-pill-checkbox:border-primary group-data-checked/filter-pill-checkbox:bg-primary group-data-checked/filter-pill-checkbox:text-primary-foreground dark:bg-input/30 dark:group-data-checked/filter-pill-checkbox:bg-primary"
      >
        <CheckboxPrimitive.Indicator className="grid place-content-center [&>svg]:size-3">
          <Icon name="check" />
        </CheckboxPrimitive.Indicator>
      </span>
      {children}
    </CheckboxPrimitive.Root>
  )
}

/** The name of the filter. It is muted next to an applied value. */
function FilterPillLabel({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-filter-pill-label', {})
  const classes = cn(
    'shrink-0 group-data-applied/filter-pill:text-muted-foreground',
    className,
    variantClasses
  )

  return <span data-slot="filter-pill-label" className={classes} {...props} />
}

/**
 * The applied value. A long value is cut with an ellipsis, so the pill keeps
 * one line. Put the number of more values in a `FilterPillMore`.
 */
function FilterPillValue({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-filter-pill-value', {})
  const classes = cn('min-w-0 truncate font-medium', className, variantClasses)

  return <span data-slot="filter-pill-value" className={classes} {...props} />
}

/** The number of values that the pill does not show, such as "+2". */
function FilterPillMore({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-filter-pill-more', {})
  const classes = cn(
    'shrink-0 font-medium text-muted-foreground tabular-nums',
    className,
    variantClasses
  )

  return <span data-slot="filter-pill-more" className={classes} {...props} />
}

/** Removes the value of the filter. Give it an `aria-label` that names the filter. */
function FilterPillClear({ className, ...props }: React.ComponentProps<typeof Button>) {
  const variantClasses = getVariantClasses('cn-filter-pill-clear', {})
  const classes = cn('text-muted-foreground', className, variantClasses)

  return (
    <Button
      data-slot="filter-pill-clear"
      variant="ghost"
      size="icon-xs"
      className={classes}
      {...props}
    >
      <Icon name="close" />
    </Button>
  )
}

/** Removes the value of every filter in the row. Show it only when a filter is applied. */
function FilterClearAll({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const variantClasses = getVariantClasses('cn-filter-clear-all', {})
  const classes = cn('text-muted-foreground', className, variantClasses)

  return (
    <Button data-slot="filter-clear-all" variant="ghost" size="sm" className={classes} {...props}>
      {children ?? 'Clear all'}
    </Button>
  )
}

/**
 * The button that opens the filter panel, for a page with many filters. The
 * row then shows this button in place of the pills. Put the number of
 * applied filters in a `FilterPanelCount`; the panel mode shows no values in
 * the row. Give it to a `SheetTrigger` as `render`.
 */
function FilterPanelTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const variantClasses = getVariantClasses('cn-filter-panel-trigger', {})
  const classes = cn(className, variantClasses)

  return (
    <Button
      data-slot="filter-panel-trigger"
      variant="outline"
      size="sm"
      className={classes}
      {...props}
    >
      <Icon name="filter" />
      {children ?? 'Filters'}
    </Button>
  )
}

/** The number of applied filters on the `FilterPanelTrigger`. Leave it out when none is applied. */
function FilterPanelCount({ className, ...props }: React.ComponentProps<'span'>) {
  const variantClasses = getVariantClasses('cn-filter-panel-count', {})
  const classes = cn(
    'inline-grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-semibold text-primary-foreground tabular-nums',
    className,
    variantClasses
  )

  return <span data-slot="filter-panel-count" className={classes} {...props} />
}

/**
 * The part of the panel that scrolls, between the `SheetHeader` and the
 * `SheetFooter`. It holds one `FilterPanelGroup` for each filter. The groups
 * give the space above and below, so the body has side padding only.
 */
function FilterPanelBody({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-filter-panel-body', {})
  const classes = cn('min-h-0 flex-1 overflow-y-auto px-5', className, variantClasses)

  return <div data-slot="filter-panel-body" className={classes} {...props} />
}

/**
 * One filter in the panel: a `FilterPanelGroupHeader`, then the control of
 * the filter, open in place. A line divides it from the group above.
 */
function FilterPanelGroup({ className, ...props }: React.ComponentProps<'section'>) {
  const variantClasses = getVariantClasses('cn-filter-panel-group', {})
  const classes = cn('flex flex-col gap-2.5 py-4 not-first:border-t', className, variantClasses)

  return <section data-slot="filter-panel-group" className={classes} {...props} />
}

/** The title of the group and, when the filter is applied, a `FilterPanelGroupClear`. */
function FilterPanelGroupHeader({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-filter-panel-group-header', {})
  const classes = cn('flex min-h-6 items-center justify-between gap-2', className, variantClasses)

  return <div data-slot="filter-panel-group-header" className={classes} {...props} />
}

function FilterPanelGroupTitle({ className, ...props }: React.ComponentProps<'h3'>) {
  const variantClasses = getVariantClasses('cn-filter-panel-group-title', {})
  const classes = cn('text-sm font-semibold', className, variantClasses)

  return <h3 data-slot="filter-panel-group-title" className={classes} {...props} />
}

/** Removes the value of one filter in the panel. Give it an `aria-label` that names the filter. */
function FilterPanelGroupClear({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const variantClasses = getVariantClasses('cn-filter-panel-group-clear', {})
  const classes = cn('-me-2 text-muted-foreground', className, variantClasses)

  return (
    <Button
      data-slot="filter-panel-group-clear"
      variant="ghost"
      size="xs"
      className={classes}
      {...props}
    >
      {children ?? 'Clear'}
    </Button>
  )
}

/**
 * The period stepper. A period is always set, so it has no empty state and
 * no clear button. It sits first in the row and holds three parts:
 * `FilterPeriodPrevious`, `FilterPeriodTrigger` and `FilterPeriodNext`.
 */
function FilterPeriod({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-filter-period', {})
  const classes = cn(
    'inline-flex h-7 items-stretch rounded-lg bg-card text-[0.8rem] whitespace-nowrap text-foreground shadow-surface',
    className,
    variantClasses
  )

  return <div role="group" data-slot="filter-period" className={classes} {...props} />
}

const periodStepClasses =
  'inline-flex w-6.5 shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:relative focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5'

/** Steps to the period before. Give it an `aria-label` that names the unit, such as "Previous month". */
function FilterPeriodPrevious({ className, ...props }: ButtonPrimitive.Props) {
  const variantClasses = getVariantClasses('cn-filter-period-previous', {})
  const classes = cn(
    periodStepClasses,
    'rounded-s-[calc(var(--radius-lg)-1px)]',
    className,
    variantClasses
  )

  return (
    <ButtonPrimitive data-slot="filter-period-previous" className={classes} {...props}>
      <Icon name="caret-left" />
    </ButtonPrimitive>
  )
}

/** Steps to the period after. Give it an `aria-label` that names the unit, such as "Next month". */
function FilterPeriodNext({ className, ...props }: ButtonPrimitive.Props) {
  const variantClasses = getVariantClasses('cn-filter-period-next', {})
  const classes = cn(
    periodStepClasses,
    'rounded-e-[calc(var(--radius-lg)-1px)]',
    className,
    variantClasses
  )

  return (
    <ButtonPrimitive data-slot="filter-period-next" className={classes} {...props}>
      <Icon name="caret-right" />
    </ButtonPrimitive>
  )
}

/**
 * The current period, such as "September 2026". It opens the menu of units
 * (give it to a `DropdownMenuTrigger` as `render`). A line on each side
 * divides it from the step buttons, and it keeps a minimum width, so the
 * buttons do not move for each step.
 */
function FilterPeriodTrigger({ className, children, ...props }: ButtonPrimitive.Props) {
  const variantClasses = getVariantClasses('cn-filter-period-trigger', {})
  const classes = cn(
    'inline-flex min-w-36 cursor-pointer items-center justify-center gap-1 border-x border-border px-2 font-medium outline-none hover:bg-muted focus-visible:relative focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted',
    className,
    variantClasses
  )

  return (
    <ButtonPrimitive data-slot="filter-period-trigger" className={classes} {...props}>
      {children}
      <Icon name="caret-down" className="size-3.5 shrink-0 text-muted-foreground" />
    </ButtonPrimitive>
  )
}

export {
  FilterBar,
  FilterClearAll,
  FilterPanelBody,
  FilterPanelCount,
  FilterPanelGroup,
  FilterPanelGroupClear,
  FilterPanelGroupHeader,
  FilterPanelGroupTitle,
  FilterPanelTrigger,
  FilterPeriod,
  FilterPeriodNext,
  FilterPeriodPrevious,
  FilterPeriodTrigger,
  FilterPill,
  FilterPillCheckbox,
  FilterPillClear,
  FilterPillLabel,
  FilterPillMore,
  FilterPillTrigger,
  FilterPillValue,
}
