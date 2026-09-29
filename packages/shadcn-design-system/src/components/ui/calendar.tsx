import { cva, type VariantProps } from 'class-variance-authority'
import {
  Button as AriaButton,
  Calendar as CalendarPrimitive,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  RangeCalendar as RangeCalendarPrimitive,
  type CalendarProps,
  type DateValue,
  type RangeCalendarProps,
} from 'react-aria-components'

import { buttonVariants } from './button.tsx'
import { Icon } from '../../icons/registry.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * One day in the grid.
 *
 * The hover rule carries `not-data-selected`, because a selected day that is
 * also under the pointer must keep its own colour. Tailwind decides the order
 * of two `data-` rules itself, so the two rules must not be able to meet.
 *
 * The variant sets the colour family of both the hover and the selection.
 * `default` uses the colour of the default button, and `primary` uses the
 * colour of the primary button.
 */
const calendarDayVariants = cva(
  'relative flex size-(--cell-size) cursor-default items-center justify-center rounded-md text-sm transition-colors outline-none select-none data-focus-visible:ring-2 data-focus-visible:ring-ring data-focus-visible:ring-offset-1 data-focus-visible:ring-offset-background data-outside-month:text-muted-foreground/50 data-today:font-medium data-unavailable:text-destructive data-unavailable:line-through data-disabled:text-muted-foreground/50',
  {
    variants: {
      variant: {
        default:
          'not-data-selected:data-hovered:bg-primary/10 not-data-selected:not-data-hovered:data-today:bg-muted data-selected:bg-primary data-selected:text-primary-foreground',
        primary:
          'not-data-selected:data-hovered:bg-accent/10 not-data-selected:not-data-hovered:data-today:bg-muted data-selected:bg-accent data-selected:text-accent-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

/**
 * The month grid. It draws one month, and it speaks the date type of its
 * primitive, not a string. The date picker above it converts to and from
 * ISO text, so a date is converted once.
 *
 * Two kinds of date cannot be picked, and they are not the same:
 *
 * - A date outside `minValue` or `maxValue` is disabled. The keyboard skips
 *   it, and it draws dim.
 * - A date that `isDateUnavailable` answers for stays focusable. It draws in
 *   the destructive colour with a line through it, so a person who reaches
 *   it is told why it cannot be picked.
 */
function Calendar<T extends DateValue>({
  className,
  variant = 'default',
  ...props
}: Omit<CalendarProps<T>, 'children' | 'className'> &
  VariantProps<typeof calendarDayVariants> & { className?: string }) {
  const variantClasses = getVariantClasses('cn-calendar', { variant })
  const classes = cn('w-fit [--cell-size:--spacing(9)]', className, variantClasses)

  return (
    <CalendarPrimitive data-slot="calendar" className={classes} {...props}>
      <CalendarMonth
        gridClassName="border-spacing-0.5"
        dayClassName={cn(calendarDayVariants({ variant }))}
      />
    </CalendarPrimitive>
  )
}

/**
 * The days inside a range, but not at its ends. They take a light fill of
 * the selection colour and no corners, so the range draws as one band. Each
 * rule names more attributes than the `data-selected` rule of the variant,
 * so it wins over that rule.
 */
const rangeDayVariants = cva(
  'data-selection-end:rounded-s-none data-selection-start:rounded-e-none data-selection-start:data-selection-end:rounded-md data-selected:not-data-selection-start:not-data-selection-end:rounded-none data-selected:not-data-selection-start:not-data-selection-end:text-foreground',
  {
    variants: {
      variant: {
        default: 'data-selected:not-data-selection-start:not-data-selection-end:bg-primary/10',
        primary: 'data-selected:not-data-selection-start:not-data-selection-end:bg-accent/10',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

/**
 * The month grid for a range of dates. The first click sets the start, the
 * second sets the end. It speaks the date type of its primitive, like
 * `Calendar`, and the value is `{ start, end }`.
 *
 * The columns have no gap between them, so the days of a range join into one
 * band. The rows keep their gap.
 */
function RangeCalendar<T extends DateValue>({
  className,
  variant = 'default',
  ...props
}: Omit<RangeCalendarProps<T>, 'children' | 'className'> &
  VariantProps<typeof calendarDayVariants> & { className?: string }) {
  const variantClasses = getVariantClasses('cn-range-calendar', { variant })
  const classes = cn('w-fit [--cell-size:--spacing(9)]', className, variantClasses)

  return (
    <RangeCalendarPrimitive data-slot="range-calendar" className={classes} {...props}>
      <CalendarMonth
        gridClassName="border-spacing-x-0 border-spacing-y-0.5"
        dayClassName={cn(calendarDayVariants({ variant }), rangeDayVariants({ variant }))}
      />
    </RangeCalendarPrimitive>
  )
}

/** The header and the grid of one month. Both calendars draw it. */
function CalendarMonth({
  gridClassName,
  dayClassName,
}: {
  gridClassName: string
  dayClassName: string
}) {
  const navClasses = cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }))

  return (
    <>
      <header className="flex items-center justify-between gap-1 pb-2">
        <AriaButton slot="previous" data-slot="calendar-previous" className={navClasses}>
          <Icon name="caret-left" />
        </AriaButton>
        <CalendarHeading data-slot="calendar-heading" className="text-sm font-medium select-none" />
        <AriaButton slot="next" data-slot="calendar-next" className={navClasses}>
          <Icon name="caret-right" />
        </AriaButton>
      </header>

      <CalendarGrid
        data-slot="calendar-grid"
        className={cn('w-full border-separate', gridClassName)}
      >
        <CalendarGridHeader>
          {(day) => (
            <CalendarHeaderCell
              data-slot="calendar-weekday"
              className="size-(--cell-size) text-xs font-medium text-muted-foreground select-none"
            >
              {day}
            </CalendarHeaderCell>
          )}
        </CalendarGridHeader>
        <CalendarGridBody>
          {(date) => <CalendarCell date={date} data-slot="calendar-day" className={dayClassName} />}
        </CalendarGridBody>
      </CalendarGrid>
    </>
  )
}

export { Calendar, RangeCalendar, calendarDayVariants }
