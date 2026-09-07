import type { Middleware } from '@backlit/sdk/types'

import { currentUser, parseAgentUser } from './current_user.ts'

/**
 * Puts the request's user where a view resolver can read it. Middleware is
 * where a header or cookie becomes a context value ([[0103]]), and the rest
 * of the request runs inside the store so the value is there for every
 * resolver.
 *
 * The Backlit client sends no custom header, but it sends cookies. The chat
 * block writes the user into a cookie, the way a session would, and the
 * chat route still accepts the header for scripts.
 */
const withAgentUser: Middleware = (_ctx, request, next) => {
  const value = request?.cookies()['backlit-user'] ?? request?.headers()['x-backlit-user']
  return currentUser.run(parseAgentUser(value), () => next())
}

export default withAgentUser
