import { serve } from '@hono/node-server'
import { Hono } from 'hono'

import { app as backlit } from './app.ts'

/*
 * A thin Hono host over the Backlit app. Backlit ships no server: it exposes the
 * methods, and this host wires them to routes. Both handlers return the wire
 * payloads bare — the manifest and the view node — with no envelope yet.
 */
const server = new Hono()

// The app-shell boot payload. Answered from the app alone: no resource is loaded.
server.get('/manifest', (c) => c.json(backlit.toManifest()))

// One view, addressed by resource and view id. This is the loadResource →
// getView → resolve chain, straight in the route. Loading the resource is where
// its module is first imported.
server.get('/:resource/:view', async (c) => {
  const { resource, view } = c.req.param()

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    return c.json({ error: `Unknown resource "${resource}"` }, 404)
  }

  const definition = loaded.getView(view)
  if (!definition) {
    return c.json({ error: `Unknown view "${resource}/${view}"` }, 404)
  }

  return c.json(await definition.resolve({}))
})

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground on http://localhost:${port}`)
