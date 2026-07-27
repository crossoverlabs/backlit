import { Hono } from 'hono'
import { serve } from '@hono/node-server'

import { app as backlit } from './app.ts'

/*
 * A thin Hono host over the Backlit app. Backlit ships no server: it exposes the
 * methods, and this host wires them to routes. Both handlers return the wire
 * payloads bare — the manifest and the view node — with no envelope yet.
 *
 * The wire routes are mounted under `/api` so they never collide with the SPA's
 * own URLs: `/users/list` is a client route in the browser and, unprefixed,
 * would also be the view endpoint. Vite serves the client and proxies `/api`
 * here, and the frontend's transport is pointed at `/api` to match ([[0023]] —
 * the web host owns the URL scheme).
 */
const api = new Hono()

// The app-shell boot payload. Answered from the app alone: no resource is loaded.
api.get('/manifest', (c) => c.json(backlit.toManifest()))

// One view, addressed by resource and view id. This is the loadResource →
// getView → resolve chain, straight in the route. Loading the resource is where
// its module is first imported.
//
// The same address serves a partial. `X-Backlit-Zone` names one zone and the
// response is that zone's node instead of the whole view — a header rather than
// a distinct URL, so the address stays equal to the page's canonical state
// ([[0023]]).
api.get('/:resource/:view', async (c) => {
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

  const zoneId = c.req.header('X-Backlit-Zone')
  if (zoneId) {
    const zone = await definition.resolveZone(zoneId)

    // No zone in this view carries that id. A not-found rather than an error:
    // composition ran and simply had nothing to answer with.
    if (!zone) {
      return c.json({ error: `Unknown zone "${zoneId}" in "${resource}/${view}"` }, 404)
    }

    return c.json(zone)
  }

  return c.json(await definition.resolve())
})

const server = new Hono()
server.route('/api', api)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
