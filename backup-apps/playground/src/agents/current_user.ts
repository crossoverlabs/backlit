import { AsyncLocalStorage } from 'node:async_hooks'

import type { AgentUser } from './support.ts'

/*
 * The user of the current request, for the agent spike. The SDK has no user
 * on its request context yet, so the host keeps one here: the middleware
 * reads the header and runs the rest of the request inside this store, and
 * a view resolver reads it back. The Hono chat route reads the header
 * directly, through the same parser. All of it goes away when the SDK
 * supplies the user.
 */

/** The user of the request in progress, set by the middleware. */
export const currentUser = new AsyncLocalStorage<AgentUser>()

/**
 * Reads a user from the `X-Backlit-User` header value, as `name:role`. A
 * missing or malformed value is a viewer named "guest".
 */
export function parseAgentUser(header: string | undefined): AgentUser {
  const [name, role] = (header ?? '').split(':')
  return {
    name: name || 'guest',
    role: role === 'admin' ? 'admin' : 'viewer',
  }
}
