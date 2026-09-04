import { z } from 'zod'
import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'

import { verifyPassword } from './password.ts'
import { repositories } from '../container.ts'
import { readSession, signSession, sessionCookie, sessionMaxAge } from './session.ts'
import type { AgentRecord, SessionAgent } from '../types.ts'

const credentials = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
})

/** The part of an agent the browser may hold. */
function toSessionAgent(agent: AgentRecord): SessionAgent {
  return { id: agent.id, name: agent.name, email: agent.email, role: agent.role }
}

/**
 * The sign-in routes beside the Backlit routes. They own the session
 * cookie; the Backlit middleware only reads it.
 */
export function authRoutes(): Hono {
  const routes = new Hono()

  routes.post('/login', async (c) => {
    const parsed = credentials.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) {
      return c.json({ message: 'Enter your email and password.' }, 422)
    }

    const agent = await repositories.agents.findByEmail(parsed.data.email)
    const valid =
      agent !== null &&
      agent.active &&
      agent.passwordHash !== null &&
      (await verifyPassword(parsed.data.password, agent.passwordHash))
    if (!valid) {
      return c.json({ message: 'The email or the password is wrong.' }, 401)
    }

    setCookie(c, sessionCookie, signSession(agent.id), {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: sessionMaxAge,
    })
    return c.json({ agent: toSessionAgent(agent) })
  })

  routes.post('/logout', (c) => {
    deleteCookie(c, sessionCookie, { path: '/' })
    return c.json({ ok: true })
  })

  routes.get('/me', async (c) => {
    const agentId = readSession(getCookie(c, sessionCookie))
    const agent = agentId === null ? null : await repositories.agents.find(agentId)
    if (agent === null || !agent.active) {
      return c.json({ message: 'Not signed in.' }, 401)
    }
    return c.json({ agent: toSessionAgent(agent) })
  })

  return routes
}
