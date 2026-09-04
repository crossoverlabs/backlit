import type { SessionAgent } from '../types.ts'

/*
 * The browser side of the session. The cookie is HttpOnly, so the client
 * learns who is signed in only by asking the server.
 */

let cached: { agent: SessionAgent; at: number } | null = null
const cacheFor = 60_000

/** The signed-in agent, or null. The answer is kept for one minute. */
export async function currentAgent(): Promise<SessionAgent | null> {
  if (cached !== null && Date.now() - cached.at < cacheFor) return cached.agent

  const response = await fetch('/api/auth/me')
  if (!response.ok) {
    cached = null
    return null
  }
  const { agent } = (await response.json()) as { agent: SessionAgent }
  cached = { agent, at: Date.now() }
  return agent
}

/** Signs in. Resolves to the agent, or rejects with the server's message. */
export async function login(email: string, password: string): Promise<SessionAgent> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = (await response.json()) as { agent?: SessionAgent; message?: string }
  if (!response.ok || body.agent === undefined) {
    throw new Error(body.message ?? 'Sign in failed.')
  }
  cached = { agent: body.agent, at: Date.now() }
  return body.agent
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' })
  cached = null
}
