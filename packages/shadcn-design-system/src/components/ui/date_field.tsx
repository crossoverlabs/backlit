import * as React from 'react'
import { CalendarBlankIcon } from '@phosphor-icons/react'
import { cva, type VariantProps } from 'class-variance-authority'
import { parseDate, type CalendarDate, type DateValue } from '@internationalized/date'
import {
  DateField as DateFieldPrimitive,
  DateInput,
  DateSegment,
  Label as AriaLabel,
  type DateFieldProps as DateFieldPrimitiveProps,
} from 'react-aria-components'

import { Button } from './button.tsx'
import { Calendar } from './calendar.tsx'
import { Popover, PopoverContent, PopoverTrigger } from './popover.tsx'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * Reads an ISO date. A value that is not a date reads as no value, so a bad
 * record draws an empty field instead of stopping the page.
 */
function dateOf(value: string | undefined): CalendarDate | undefined {
  if (value === undefined || value === '') {
    return undefined
  }

  try {
    return parseDate(value)
  } catch {
    return undefined
  }
}

/**
 * Reads pasted text as a date.
 *
 * ISO text is taken as it is. Other text is read in the order the locale
 * writes its dates, so `03/04/2026` is read the way the parts show it. Text
 * that is not a date answers with nothing, and the field keeps its value.
 */
function isoFromText(text: string): string | undefined {
  const trimmed = text.trim()

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return dateOf(trimmed) === undefined ? undefined : trimmed
  }

  const numbers = trimmed.match(/\d+/g)

  if (numbers === null || numbers.length < 3) {
    return undefined
  }

  const order = new Intl.DateTimeFormat()
    .formatToParts(new Date())
    .map((part) => part.type)
    .filter((type) => type === 'day' || type === 'month' || type === 'year')

  const parts = new Map<string, string>()

  order.forEach((type, index) => {
    const number = numbers[index]

    if (number !== undefined) {
      parts.set(type, number)
    }
  })

  const rawYear = parts.get('year')
  const rawMonth = parts.get('month')
  const rawDay = parts.get('day')

  if (rawYear === undefined || rawMonth === undefined || rawDay === undefined) {
    return undefined
  }

  const year = rawYear.length <= 2 ? `20${rawYear.padStart(2, '0')}` : rawYear.padStart(4, '0')
  const iso = `${year}-${rawMonth.padStart(2, '0')}-${rawDay.padStart(2, '0')}`

  return dateOf(iso) === undefined ? undefined : iso
}

const dateSegmentVariants = cva(
  'rounded-sm px-0.5 tabular-nums outline-none data-placeholder:text-muted-foreground data-[type=literal]:px-0 data-[type=literal]:text-muted-foreground data-disabled:text-muted-foreground/50',
  {
    variants: {
      variant: {
        default: 'data-focused:bg-primary/10',
        primary: 'data-focused:bg-accent/10',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

type DateFieldProps = Omit<
  DateFieldPrimitiveProps<CalendarDate>,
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
     * The date, as an ISO date such as `2026-09-16`. Nothing means the field
     * is empty. The field is always controlled, so the caller holds the date.
     */
    value: string | undefined
    /** Answers with the ISO date, or with nothing when the field is cleared. */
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
 * A date, typed or picked.
 *
 * Every part of the date is its own control, so a person types the day, the
 * month and the year in the order of their locale, and the arrow keys change
 * the part under the cursor. The button opens the month grid.
 *
 * The field speaks ISO dates. It reads and writes text such as `2026-09-16`,
 * and the date type of the primitive stays inside.
 */
function DateField({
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
  ...props
}: DateFieldProps) {
  const [open, setOpen] = React.useState(false)

  const variantClasses = getVariantClasses('cn-date-field', { variant })
  const segmentClasses = cn(dateSegmentVariants({ variant }))
  const labelClasses = cn(
    'flex w-fit items-center gap-2 text-sm leading-none font-medium select-none in-data-disabled:opacity-50',
    getVariantClasses('cn-date-field-label', {})
  )

  const unavailable = React.useCallback(
    (date: DateValue) => {
      if (unavailableWeekdays?.includes(date.toDate('UTC').getUTCDay())) {
        return true
      }

      const iso = date.toString()

      if (unavailableDates?.includes(iso)) {
        return true
      }

      return isDateUnavailable?.(iso) ?? false
    },
    [unavailableDates, unavailableWeekdays, isDateUnavailable]
  )

  const selected = dateOf(value) ?? null
  const minValue = dateOf(min)
  const maxValue = dateOf(max)

  const change = (next: DateValue | null) => {
    onValueChange(next === null ? undefined : next.toString())
  }

  /*
   * The parts are not editable elements, so the primitive gives them no paste
   * of their own. The event still reaches this handler from the part under
   * the cursor, so the field reads the text itself.
   */
  const paste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const iso = isoFromText(event.clipboardData.getData('text/plain'))

    if (iso === undefined) {
      return
    }

    event.preventDefault()
    onValueChange(iso)
  }

  return (
    <DateFieldPrimitive
      data-slot="date-field"
      className="flex flex-col gap-2"
      value={selected}
      onChange={change}
      minValue={minValue ?? null}
      maxValue={maxValue ?? null}
      isDateUnavailable={unavailable}
      {...props}
    >
      {label === undefined ? null : (
        <AriaLabel data-slot="date-field-label" className={labelClasses}>
          {label}
        </AriaLabel>
      )}
      <div
        data-slot="date-field-control"
        onPaste={paste}
        className={cn(
          'flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg border border-input bg-transparent py-1 pr-1 pl-2.5 text-base transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 in-data-invalid:border-destructive in-data-invalid:ring-3 in-data-invalid:ring-destructive/20 in-data-disabled:pointer-events-none in-data-disabled:bg-input/50 in-data-disabled:opacity-50 md:text-sm dark:bg-input/30',
          className,
          variantClasses
        )}
      >
        <DateInput data-slot="date-field-input" className="flex flex-1 items-center">
          {(segment) => (
            <DateSegment
              segment={segment}
              data-slot="date-field-segment"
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
              value={selected}
              onChange={(next) => {
                change(next)
                setOpen(false)
              }}
              minValue={minValue ?? null}
              maxValue={maxValue ?? null}
              isDateUnavailable={unavailable}
            />
          </PopoverContent>
        </Popover>
      </div>
    </DateFieldPrimitive>
  )
}

export { DateField, dateSegmentVariants }
