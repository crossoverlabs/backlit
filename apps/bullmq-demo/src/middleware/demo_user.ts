import type { Middleware } from '@backlit/sdk/types'

/**
 * Signs in a fixed user for local development ([[0205]]). The core rejects a
 * private address without `ctx.user`. An auth extension replaces this
 * middleware when the demo gets authentication.
 */
const demoUser: Middleware = async (ctx, next) => {
  ctx.user = {}
  return next()
}

export default demoUser
