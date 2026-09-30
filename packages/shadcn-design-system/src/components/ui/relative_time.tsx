import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'
import { Badge } from './badge.tsx'
import { ToneText } from './tone_text.tsx'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.tsx'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

type RelativeTimeTone = 'neutral' | 'warning' | 'danger'

type RelativeTimeBaseProps = {
  className?: string
  /** The instant, as the ISO string the protocol sends for a `datetime`. */
  value: string
  /**
   * How a `deadline` or an `age` draws: text in the colour of its tone, or a
   * badge with a clock. A `relative` value always draws as text.
   */
  look?: 'text' | 'badge'
  /** The present, for stories and tests. Absent means the clock, and the text updates each minute. */
  now?: string | number
  /** What the time is, before the full date in the tooltip, such as "Resolution due". */
  label?: string
  /** The IANA zone of the full date in the tooltip. Absent means the viewer's zone. */
  timeZone?: string
  locale?: string
}

/**
 * The display variants of a date that show it against the present: `relative`
 * has no tone, `deadline` counts down to its time and then passes, and `age`
 * counts up from its time. The limits are seconds, and each variant takes
 * only its own.
 */
type RelativeTimeProps = RelativeTimeBaseProps &
  (
    | { variant?: 'relative' }
    | {
        variant: 'deadline'
        /** The seconds before the time from which the value is a warning. */
        warnWithin?: number
      }
    | {
        variant: 'age'
        /** The age in seconds from which the value is a warning. */
        warnAfter?: number
        /** The age in seconds from which the value is a danger. */
        dangerAfter?: number
      }
  )

/** Reads the present from the prop, or from the clock each minute. */
function useNow(now: string | number | undefined): number {
  const [clock, setClock] = React.useState(() => Date.now())

  React.useEffect(() => {
    if (now !== undefined) {
      return
    }
    const timer = window.setInterval(() => setClock(Date.now()), MINUTE)
    return () => window.clearInterval(timer)
  }, [now])

  return now === undefined ? clock : typeof now === 'number' ? now : Date.parse(now)
}

/** Inside seven days a phrase ("in 3 hours", "20 minutes ago"), outside a medium date. */
function formatPhrase(delta: number, instant: Date, locale: string | undefined): string {
  if (Math.abs(delta) > WEEK) {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(instant)
  }

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (Math.abs(delta) < HOUR) return relative.format(Math.round(delta / MINUTE), 'minute')
  if (Math.abs(delta) < DAY) return relative.format(Math.round(delta / HOUR), 'hour')
  return relative.format(Math.round(delta / DAY), 'day')
}

/** The time to a deadline in its two largest units: "1d 4h", "1h 25m", "12m", "−20m". A zero unit drops. */
function formatCountdown(delta: number): string {
  const size = Math.round(Math.abs(delta) / MINUTE)
  const days = Math.floor(size / 1_440)
  const hours = Math.floor((size % 1_440) / 60)
  const minutes = size % 60
  const text =
    days > 0
      ? hours === 0
        ? `${days}d`
        : `${days}d ${hours}h`
      : hours > 0
        ? minutes === 0
          ? `${hours}h`
          : `${hours}h ${minutes}m`
        : `${minutes}m`

  return delta < 0 ? `−${text}` : text
}

function toneOf(props: RelativeTimeProps, delta: number): RelativeTimeTone {
  if (props.variant === 'deadline') {
    if (delta < 0) return 'danger'
    if (props.warnWithin !== undefined && delta < props.warnWithin * 1000) return 'warning'
    return 'neutral'
  }

  if (props.variant === 'age') {
    const age = -delta
    if (props.dangerAfter !== undefined && age >= props.dangerAfter * 1000) return 'danger'
    if (props.warnAfter !== undefined && age >= props.warnAfter * 1000) return 'warning'
  }

  return 'neutral'
}

const BADGE_VARIANT = {
  neutral: 'outline',
  warning: 'warning',
  danger: 'destructive',
} as const

/**
 * A date-time shown against the present, with the full date in a tooltip.
 *
 * `relative` is a phrase inside seven days and a medium date outside, as the
 * `relative` display variant of a date field is. `deadline` shows the time
 * left, and after the time a minus sign; it is a warning within
 * `warnWithin` seconds and a danger after the time. `age` is a phrase; it is
 * a warning after `warnAfter` seconds and a danger after `dangerAfter`
 * seconds. The server cannot send a tone that changes with the clock, so the
 * part works it out, and without a `now` it updates each minute.
 *
 * A value that does not parse renders nothing.
 */
function RelativeTime(props: RelativeTimeProps) {
  const { value, look = 'text', now, label, timeZone, locale, className } = props
  const variant = props.variant ?? 'relative'
  const present = useNow(now)
  const instant = new Date(value)

  if (Number.isNaN(instant.getTime())) {
    return null
  }

  const delta = instant.getTime() - present
  const tone = toneOf(props, delta)
  const text =
    variant === 'deadline' ? formatCountdown(delta) : formatPhrase(delta, instant, locale)
  const full = new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
    timeStyle: 'short',
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(instant)
  const badge = look === 'badge' && variant !== 'relative'

  const variantClasses = getVariantClasses('cn-relative-time', { variant, tone, look })
  const classes = cn('whitespace-nowrap tabular-nums', className, variantClasses)

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          badge ? (
            <Badge variant={BADGE_VARIANT[tone]} render={<time dateTime={value} />} />
          ) : (
            <time dateTime={value} />
          )
        }
        data-slot="relative-time"
        data-tone={tone}
        tabIndex={0}
        className={classes}
      >
        {badge ? (
          <>
            <Icon name="clock" />
            {text}
          </>
        ) : tone === 'neutral' ? (
          text
        ) : (
          <ToneText tone={tone}>{text}</ToneText>
        )}
      </TooltipTrigger>
      <TooltipContent>{label === undefined ? full : `${label} · ${full}`}</TooltipContent>
    </Tooltip>
  )
}

export { RelativeTime }
