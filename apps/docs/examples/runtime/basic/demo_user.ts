import type { Middleware } from '@backlit/sdk/types'

// [!code highlight]
const demoUser: Middleware = async (ctx, next) => {
  // An auth extension sets the signed-in user. Without one, a private
  // address returns 401.
  ctx.user = {}
  return next()
}

export default demoUser
