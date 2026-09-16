import {
  parseDate,
  parseDateTime,
  toCalendarDateTime,
  type CalendarDate,
  type CalendarDateTime,
} from '@internationalized/date'

/**
 * Reads an ISO date. A value that is not a date reads as no value, so a bad
 * record draws an empty field instead of stopping the page.
 */
export function dateOf(value: string | undefined): CalendarDate | undefined {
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
 * Reads an ISO date and time, such as `2026-09-16T14:30`. A value that gives
 * the date only reads as midnight on that date. A value that is not a date
 * and time reads as no value.
 *
 * The millisecond is cut, so a date and time always writes back as
 * `YYYY-MM-DDTHH:MM:SS`.
 */
export function dateTimeOf(value: string | undefined): CalendarDateTime | undefined {
  if (value === undefined || value === '') {
    return undefined
  }

  try {
    return parseDateTime(value).set({ millisecond: 0 })
  } catch {
    const date = dateOf(value)

    return date === undefined ? undefined : toCalendarDateTime(date)
  }
}

/**
 * Answers with the order in which the locale writes the parts of a date.
 */
function localeDateOrder(): string[] {
  return new Intl.DateTimeFormat()
    .formatToParts(new Date())
    .map((part) => part.type)
    .filter((type) => type === 'day' || type === 'month' || type === 'year')
}

/**
 * Reads pasted text as a date.
 *
 * ISO text is taken as it is. Other text is read in the order the locale
 * writes its dates, so `03/04/2026` is read the way the parts show it. Text
 * that is not a date answers with nothing, and the field keeps its value.
 */
export function isoFromText(text: string): string | undefined {
  const trimmed = text.trim()

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return dateOf(trimmed) === undefined ? undefined : trimmed
  }

  const numbers = trimmed.match(/\d+/g)

  if (numbers === null || numbers.length < 3) {
    return undefined
  }

  const parts = new Map<string, string>()

  localeDateOrder().forEach((type, index) => {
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

/**
 * Reads a time of day, such as `14:30`, `2:30 pm` or `14:30:45`. Answers with
 * the hour, the minute and the second. Text that is not a time answers with
 * nothing.
 */
function timeFromText(text: string): { hour: number; minute: number; second: number } | undefined {
  const match = text
    .trim()
    .match(
      /^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([ap])\.?m\.?$|^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?$/i
    )

  if (match === null) {
    return undefined
  }

  const half = match[4]?.toLowerCase()
  const rawHour = match[1] ?? match[5]
  const rawMinute = match[2] ?? match[6]
  const rawSecond = match[3] ?? match[7]

  if (rawHour === undefined || rawMinute === undefined) {
    return undefined
  }

  let hour = Number(rawHour)
  const minute = Number(rawMinute)
  const second = rawSecond === undefined ? 0 : Number(rawSecond)

  if (half === 'p' && hour < 12) {
    hour = hour + 12
  }

  if (half === 'a' && hour === 12) {
    hour = 0
  }

  if (hour > 23 || minute > 59 || second > 59) {
    return undefined
  }

  return { hour, minute, second }
}

/**
 * Reads pasted text as a date and a time.
 *
 * ISO text is taken as it is. Other text is cut at the `T` or at the first
 * space, the date is read the way the locale writes it, and the rest is read
 * as a time. Text that gives the date only reads as midnight on that date.
 */
export function isoDateTimeFromText(text: string): string | undefined {
  const trimmed = text.trim()
  const parsed = dateTimeOf(trimmed)

  if (parsed !== undefined && /^\d{4}-\d{2}-\d{2}([T ]|$)/.test(trimmed)) {
    return parsed.toString()
  }

  const cut = trimmed.search(/[T]|\s(?=\d{1,2}[:.]\d{2})/i)
  const datePart = cut === -1 ? trimmed : trimmed.slice(0, cut)
  const timePart = cut === -1 ? '' : trimmed.slice(cut + 1)

  const iso = isoFromText(datePart)

  if (iso === undefined) {
    return undefined
  }

  const date = dateOf(iso)

  if (date === undefined) {
    return undefined
  }

  if (timePart === '') {
    return toCalendarDateTime(date).toString()
  }

  const time = timeFromText(timePart)

  if (time === undefined) {
    return undefined
  }

  return toCalendarDateTime(date).set(time).toString()
}
