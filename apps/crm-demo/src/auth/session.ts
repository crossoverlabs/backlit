import { createHmac, timingSafeEqual } from 'node:crypto'

/** The cookie that carries the signed agent id. */
export const sessionCookie = 'crm_session'

/** How long a session lasts, in seconds. */
export const sessionMaxAge = 60 * 60 * 24 * 7

const secret = process.env.SESSION_SECRET ?? 'crm-demo-development-secret'

function signature(agentId: string) {
  return createHmac('sha256', secret).update(agentId).digest('base64url')
}

/** The cookie value for an agent: the id and its signature. */
export function signSession(agentId: string): string {
  return `${agentId}.${signature(agentId)}`
}

/**
 * The agent id inside a cookie value, or null when the value is absent,
 * malformed, or signed with another secret.
 */
export function readSession(value: string | undefined): string | null {
  if (value === undefined) return null
  const dot = value.lastIndexOf('.')
  if (dot === -1) return null

  const agentId = value.slice(0, dot)
  const given = Buffer.from(value.slice(dot + 1))
  const expected = Buffer.from(signature(agentId))
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  return agentId
}
