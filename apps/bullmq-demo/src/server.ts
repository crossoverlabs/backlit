import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { backlitRoutes } from '@backlit/hono'
import { app } from './app.ts'
import { monitor, queues, store } from './runtime.ts'

const server = new Hono()
// The demo has no user accounts. Accept browser mutations only from its local UI.
server.use('/api/*', async (ctx, next) => {
  if (ctx.req.method !== 'GET' && ctx.req.method !== 'HEAD') {
    const origin = ctx.req.header('origin')
    if (origin && !['http://127.0.0.1:5177', 'http://localhost:5177'].includes(origin))
      return ctx.json({ error: 'Origin not allowed' }, 403)
  }
  return next()
})
server.route('/api', backlitRoutes(app))
server.get('/health', (ctx) => ctx.json({ status: 'ok' }))
queues.startEvents()
monitor.start()
const listener = serve({
  fetch: server.fetch,
  hostname: '127.0.0.1',
  port: Number(process.env.PORT ?? 3013),
})
console.log('BullMQ API on http://127.0.0.1:3013')
let closing = false
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, async () => {
    if (closing) return
    closing = true
    listener.close()
    await monitor.stop()
    await queues.close()
    store.close()
  })
