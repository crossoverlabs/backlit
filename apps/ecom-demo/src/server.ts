import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { backlitRoutes } from '@backlit/hono'

import { app as backlit } from './app.ts'

/*
 * The demo store host. The wire routes are mounted under `/api`; Vite serves
 * the client on :5173 and proxies `/api` here.
 */
const server = new Hono()
server.route('/api', backlitRoutes(backlit))

const port = 3010
serve({ fetch: server.fetch, port })
console.log(`Olist demo API on http://localhost:${port}`)
