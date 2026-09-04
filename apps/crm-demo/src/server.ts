import { Hono } from 'hono'
import { getCookie } from 'hono/cookie'
import { serve } from '@hono/node-server'
import { backlitRoutes } from '@backlit/hono'

import { app as backlit } from './app.ts'
import { authRoutes } from './auth/routes.ts'
import { readSession, sessionCookie } from './auth/session.ts'

/*
 * The CRM host. The sign-in routes and the Backlit routes sit under `/api`;
 * Vite serves the client on :5175 and proxies `/api` here.
 */
const server = new Hono()
server.route('/api/auth', authRoutes())

// The manifest is not a Backlit request, so the authenticate middleware
// never sees it. The host guards it, or the navigation leaks to anyone.
server.use('/api/manifest', async (c, next) => {
  if (readSession(getCookie(c, sessionCookie)) === null) {
    return c.json({ kind: 'error', status: 401, code: 'E_UNAUTHENTICATED' }, 401)
  }
  return next()
})

server.route('/api', backlitRoutes(backlit))

const port = 3011
serve({ fetch: server.fetch, port })
console.log(`Gurgaon Homes CRM API on http://localhost:${port}`)
