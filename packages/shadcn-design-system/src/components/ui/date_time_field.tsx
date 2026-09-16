import * as React from 'react'
import { CalendarBlankIcon } from '@phosphor-icons/react'
import { type VariantProps } from 'class-variance-authority'
import {
  toCalendarDate,
  toCalendarDateTime,
  type CalendarDate,
  type CalendarDateTime,
  type DateValue,
} from '@internationalized/date'
import {
  DateField as DateFieldPrimitive,
  DateInput,
  DateSegment,
  Label as AriaLabel,
  type DateFieldProps as DateFieldPrimitiveProps,
} from 'react-aria-components'

import { Button } from './button.tsx'
import { Calendar } from './calendar.tsx'
import { dateSegmentVariants } from './date_field.tsx'
import { Popover, PopoverContent, PopoverTrigger } from './popover.tsx'
import { dateTimeOf, isoDateTimeFromText } from '../../lib/date_text.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

type DateTimeFieldProps = Omit<
  DateFieldPrimitiveProps<CalendarDateTime>,
  'children' | 'className' | 'value' | 'defaultValue' | 'onChange' | 'minValue' | 'maxValue'
> &
  VariantProps<typeof dateSegmentVariants> & {
    className?: string | undefined
    /**
     * The name of the field.
     *
     * The parts are not a labelable element, so a `label` beside the field
     * cannot name it. The field draws the label itself, which names it and
     * moves the cursor into it when a person presses the label. A field with
     * no label needs an `aria-label` instead.
     */
    label?: React.ReactNode | undefined
    /**
     * The date and time, as an ISO date and time such as
     * `2026-09-16T14:30:00`. Nothing means the field is empty. The field is
     * always controlled, so the caller holds the value.
     */
    value: string | undefined
    /**
     * Answers with the ISO date and time, or with nothing when the field is
     * cleared. The millisecond is always cut.
     */
    onValueChange: (value: string | undefined) => void
    /** The earliest date a person can pick. Dates before it are disabled. */
    min?: string | undefined
    /** The latest date a person can pick. Dates after it are disabled. */
    max?: string | undefined
    /** Dates that cannot be picked. They stay reachable and draw struck. */
    unavailableDates?: string[] | undefined
    /** Days of the week that cannot be picked, from 0 for Sunday. */
    unavailableWeekdays?: number[] | undefined
    /** Answers `true` for an ISO date that cannot be picked. */
    isDateUnavailable?: ((value: string) => boolean) | undefined
  }

/**
 * A date and a time, typed or picked.
 *
 * Every part is its own control, so a person types the day, the month, the
 * year, the hour and the minute, and the arrow keys change the part under the
 * cursor. The button opens the month grid, which changes the date and keeps
 * the time.
 *
 * `granularity` sets the smallest part shown, and is `minute` by default.
 * `hourCycle` sets a 12 or 24 hour clock. Without it, the locale decides.
 *
 * The field speaks ISO dates and times. It reads and writes text such as
 * `2026-09-16T14:30:00`, and the date type of the primitive stays inside.
 * There is no list of times. A person types the time or uses the arrow keys.
 */
function DateTimeField({
  className,
  variant = 'default',
  label,
  value,
  onValueChange,
  min,
  max,
  unavailableDates,
  unavailableWeekdays,
  isDateUnavailable,
  granularity = 'minute',
  ...props
}: DateTimeFieldProps) {
  const [open, setOpen] = React.useState(false)

  const variantClasses = getVariantClasses('cn-date-time-field', { variant })
  const segmentClasses = cn(dateSegmentVariants({ variant }))
  const labelClasses = cn(
    'flex w-fit items-center gap-2 text-sm leading-none font-medium select-none in-data-disabled:opacity-50',
    getVariantClasses('cn-date-time-field-label', {})
  )

  const unavailable = React.useCallback(
    (date: DateValue) => {
      const day = toCalendarDate(date)

      if (unavailableWeekdays?.includes(day.toDate('UTC').getUTCDay())) {
        return true
      }

      const iso = day.toString()

      if (unavailableDates?.includes(iso)) {
        return true
      }

      return isDateUnavailable?.(iso) ?? false
    },
    [unavailableDates, unavailableWeekdays, isDateUnavailable]
  )

  const selected = dateTimeOf(value) ?? null
  const minValue = dateTimeOf(min)
  const maxValue = dateTimeOf(max)

  const change = (next: CalendarDateTime | null) => {
    onValueChange(next === null ? undefined : next.toString())
  }

  /*
   * The parts are not editable elements, so the primitive gives them no paste
   * of their own. The event still reaches this handler from the part under
   * the cursor, so the field reads the text itself.
   */
  const paste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const iso = isoDateTimeFromText(event.clipboardData.getData('text/plain'))

    if (iso === undefined) {
      return
    }

    event.preventDefault()
    onValueChange(iso)
  }

  /*
   * The grid gives a date only. A field that holds a time keeps it, so a
   * person who picks another day does not lose the time they typed. An empty
   * field starts at midnight.
   */
  const pick = (next: CalendarDate | null) => {
    if (next === null) {
      change(null)
      setOpen(false)
      return
    }

    const merged =
      selected === null
        ? toCalendarDateTime(next)
        : selected.set({ year: next.year, month: next.month, day: next.day })

    change(merged)
    setOpen(false)
  }

  return (
    <DateFieldPrimitive
      data-slot="date-time-field"
      className="flex flex-col gap-2"
      granularity={granularity}
      value={selected}
      onChange={change}
      minValue={minValue ?? null}
      maxValue={maxValue ?? null}
      isDateUnavailable={unavailable}
      {...props}
    >
      {label === undefined ? null : (
        <AriaLabel data-slot="date-time-field-label" className={labelClasses}>
          {label}
        </AriaLabel>
      )}
      <div
        data-slot="date-time-field-control"
        onPaste={paste}
        className={cn(
          'flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg border border-input bg-transparent py-1 pr-1 pl-2.5 text-base transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 in-data-invalid:border-destructive in-data-invalid:ring-3 in-data-invalid:ring-destructive/20 in-data-disabled:pointer-events-none in-data-disabled:bg-input/50 in-data-disabled:opacity-50 md:text-sm dark:bg-input/30',
          className,
          variantClasses
        )}
      >
        <DateInput data-slot="date-time-field-input" className="flex flex-1 items-center">
          {(segment) => (
            <DateSegment
              segment={segment}
              data-slot="date-time-field-segment"
              className={segmentClasses}
            />
          )}
        </DateInput>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button variant="ghost" size="icon-xs" aria-label="Open the month grid" />}
          >
            <CalendarBlankIcon />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-3">
            <Calendar
              variant={variant}
              value={selected === null ? null : toCalendarDate(selected)}
              onChange={pick}
              minValue={minValue === undefined ? null : toCalendarDate(minValue)}
              maxValue={maxValue === undefined ? null : toCalendarDate(maxValue)}
              isDateUnavailable={unavailable}
            />
          </PopoverContent>
        </Popover>
      </div>
    </DateFieldPrimitive>
  )
}

export { DateTimeField }
