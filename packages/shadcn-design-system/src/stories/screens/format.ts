import { NOW } from './fixtures/job_queue.ts'

/**
 * The formatters that the screens share. All times are relative to `NOW` of
 * the fixtures, so the screens show the same text on every run.
 */

const number = new Intl.NumberFormat('en-US')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto', style: 'short' })

/** A count. From 100,000 up, the short form: 38.1M. */
export function formatCount(value: number): string {
  return value >= 100_000 ? compact.format(value) : number.format(value)
}

/** A time before or after `NOW`: "just now", "12 min. ago", "in 3 hr." */
export function formatRelative(iso: string): string {
  const seconds = (Date.parse(iso) - Date.parse(NOW)) / 1000
  const size = Math.abs(seconds)

  if (size < 45) {
    return 'just now'
  }
  if (size < 3_600) {
    return relative.format(Math.round(seconds / 60), 'minute')
  }
  if (size < 86_400) {
    return relative.format(Math.round(seconds / 3_600), 'hour')
  }
  return relative.format(Math.round(seconds / 86_400), 'day')
}

/** A duration: "840 ms", "12.4 s", "10 min", "2.1 hr". */
export function formatDuration(ms: number): string {
  if (ms < 1_000) {
    return `${ms} ms`
  }
  if (ms < 60_000) {
    return `${Number((ms / 1_000).toFixed(1))} s`
  }
  if (ms < 3_600_000) {
    return `${Math.round(ms / 60_000)} min`
  }
  return `${Number((ms / 3_600_000).toFixed(1))} hr`
}
