import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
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
  type CalendarProps,
  type DateValue,
} from 'react-aria-components'

import { buttonVariants } from './button.tsx'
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

  const navClasses = cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }))
  const dayClasses = cn(calendarDayVariants({ variant }))

  return (
    <CalendarPrimitive data-slot="calendar" className={classes} {...props}>
      <header className="flex items-center justify-between gap-1 pb-2">
        <AriaButton slot="previous" data-slot="calendar-previous" className={navClasses}>
          <CaretLeftIcon />
        </AriaButton>
        <CalendarHeading data-slot="calendar-heading" className="text-sm font-medium select-none" />
        <AriaButton slot="next" data-slot="calendar-next" className={navClasses}>
          <CaretRightIcon />
        </AriaButton>
      </header>

      <CalendarGrid data-slot="calendar-grid" className="w-full border-separate border-spacing-0.5">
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
          {(date) => <CalendarCell date={date} data-slot="calendar-day" className={dayClasses} />}
        </CalendarGridBody>
      </CalendarGrid>
    </CalendarPrimitive>
  )
}

export { Calendar, calendarDayVariants }
