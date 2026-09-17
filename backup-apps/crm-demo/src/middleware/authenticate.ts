import type { Middleware } from '@backlit/sdk/types'

import { repositories } from '../container.ts'
import { readSession, sessionCookie } from '../auth/session.ts'
import type { AgentRecord } from '../types.ts'

declare module '@backlit/sdk' {
  interface RequestContext {
    /** The signed-in agent. The authenticate middleware sets it on every request. */
    agent: AgentRecord
  }
}

/**
 * Reads the session cookie and puts the agent on the context. A request
 * without a valid session is rejected before any resource loads, so the
 * client cannot tell which addresses exist.
 */
const authenticate: Middleware = async (ctx, request, next) => {
  const agentId = readSession(request?.cookies()[sessionCookie])
  const agent = agentId === null ? null : await repositories.agents.find(agentId)
  if (agent === null || !agent.active) {
    return ctx.error(401, 'E_UNAUTHENTICATED')
  }

  Object.assign(ctx, { agent })
  return next()
}

export default authenticate
