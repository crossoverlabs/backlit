import type { Middleware } from '@backlit/sdk/types'

// [!code highlight]
const maintenance: Middleware = async (ctx, next) => {
  if (ctx.http?.headers()['x-maintenance'] === 'true') {
    return ctx.error(503, 'E_MAINTENANCE')
  }
  await next()
  return undefined
}

export default maintenance
