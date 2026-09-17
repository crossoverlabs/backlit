import { Exception } from '@poppinss/exception'
import type { RequestContext } from '@backlit/sdk'

/**
 * Turns a service error into an action rejection. A branded error with a
 * 4xx status carries a message meant for the person; anything else is a
 * bug and is thrown on.
 */
export function rejectWith(ctx: RequestContext<'action'>, error: unknown): never {
  if (error instanceof Exception && error.status >= 400 && error.status < 500) {
    ctx.fail(error.message, { code: error.code ?? 'E_ACTION_FAILED' })
  }
  throw error
}

/** Rupees with Indian digit grouping, for titles and descriptions. */
export const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/** The date range filter value as two dates. The `to` day is inclusive. */
export function dateRangeOf(range: { from?: string; to?: string } | undefined) {
  if (range === undefined) return {}
  const to = range.to === undefined ? undefined : new Date(range.to)
  if (to !== undefined) to.setDate(to.getDate() + 1)
  return {
    ...(range.from === undefined ? {} : { from: new Date(range.from) }),
    ...(to === undefined ? {} : { to }),
  }
}
