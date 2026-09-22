import { fields } from '@backlit/sdk'

/** The format of a count in a sentence, for example "4,516". */
export const countFormat = new Intl.NumberFormat('en-GB')

/** The format of a rate in a sentence, for example "42%". */
export const percentFormat = new Intl.NumberFormat('en-GB', {
  style: 'percent',
  maximumFractionDigits: 0,
})

/** The format of an edit time, for example "18 Sept 2026, 11:11 am". */
export const editedFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** A rate field. `0.42` shows as 42.0%. */
export function rate(name: string, label?: string) {
  return fields.number(name, {
    ...(label === undefined ? {} : { label }),
    format: 'percent',
    decimals: 1,
  })
}

/** The smallest open rate and the smallest click rate that a report shows as good. */
export const GOOD_OPEN_RATE = 0.4
export const GOOD_CLICK_RATE = 0.02

/** The tone of a rate: success above its threshold, and danger at or below it. */
export function rateTone(value: number, threshold: number) {
  return value > threshold ? 'success' : 'danger'
}

/**
 * The tone of a change: success when it goes the good way, danger when it
 * goes the bad way, and neutral when it stays.
 */
export function changeTone(value: number, prior: number, higherIsBetter = true) {
  if (value === prior) return 'neutral'
  return value > prior === higherIsBetter ? 'success' : 'danger'
}

/** The title of a newsletter. A draft with no subject gets a placeholder. */
export function newsletterTitle(newsletter: { subject: string }) {
  return newsletter.subject || 'Untitled draft'
}

/** A link without its protocol, the way a bar shows it. */
export function stripProtocol(url: string) {
  return url.replace(/^https?:\/\//, '')
}
