import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { backlitRoutes } from '@backlit/hono'

import { app } from './app.ts'
import { pool } from './container.ts'

const server = new Hono()
server.route('/api', backlitRoutes(app))

// This host is for local development until editor authentication is added.
const listener = serve({ fetch: server.fetch, hostname: '127.0.0.1', port: 3012 })
console.log('Newsletter API on http://127.0.0.1:3012')

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    listener.close(() => {
      void pool.end().then(() => process.exit(0))
    })
  })
}
