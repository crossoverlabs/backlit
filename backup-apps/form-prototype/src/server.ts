/*
 * THROWAWAY PROTOTYPE — a fake host.
 *
 * Two routes. The whole form on GET, and one zone on POST.
 *
 * The POST is itself a finding. [[0023]] signals a partial with a header on the
 * same URL, which works because zone state lives in the query string. A form
 * zone's state is the draft, which cannot go in a URL, so it has to travel in a
 * body — and a GET with a body is not a thing. The draft-carrying partial is
 * therefore a different request shape from the one the URL scheme describes.
 */

import { Hono } from 'hono'
import { serve } from '@hono/node-server'

import { formView, resolveZone } from './views.ts'

const api = new Hono()

api.get('/orders/create', (c) => c.json(formView()))

api.post('/orders/create/zone/:id', async (c) => {
  const id = c.req.param('id')
  const draft = await c.req.json<Record<string, unknown>>().catch(() => ({}))

  // Logged so the projection is observable: this should hold the zone's declared
  // needs and nothing else.
  console.log(`[zone:${id}] received`, JSON.stringify(draft))

  // A visible cost, so the loading state is real rather than theoretical.
  await new Promise((resolve) => setTimeout(resolve, 250))

  const zone = resolveZone(id, draft)
  if (!zone) {
    return c.json({ error: `Unknown zone "${id}"` }, 404)
  }

  return c.json(zone)
})

api.post('/orders/place', async (c) => {
  const payload = await c.req.json<Record<string, unknown>>().catch(() => ({}))
  console.log('[submit] received', JSON.stringify(payload, null, 2))
  return c.json({ ok: true, received: payload })
})

const app = new Hono()
app.route('/api', api)

serve({ fetch: app.fetch, port: 3001 }, (info) => {
  console.log(`form prototype host on http://localhost:${info.port}`)
})
