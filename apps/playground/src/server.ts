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
// A row view names its row in the last segment ([[0093]]). It is the same
// handler: which kind of view was addressed decides whether the id belongs, and
// the two mismatches — a row view without one, a collection view with one — are
// both addresses that do not exist.
api.get('/:resource/:view/:rowId?', async (c) => {
  const { resource, view, rowId } = c.req.param()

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

  if (definition.needsRow !== (rowId !== undefined)) {
    return c.json({ error: `No address "${resource}/${view}${rowId ? `/${rowId}` : ''}"` }, 404)
  }

  const zoneId = c.req.header('X-Backlit-Zone')
  if (zoneId) {
    const zone = await definition.resolveZone(zoneId, rowId)

    // No zone in this view carries that id. A not-found rather than an error:
    // composition ran and simply had nothing to answer with.
    if (!zone) {
      return c.json({ error: `Unknown zone "${zoneId}" in "${resource}/${view}"` }, 404)
    }

    return c.json(zone)
  }

  return c.json(await definition.resolve(rowId))
})

// One action, invoked. The address is the resource's, with the action named
// under a segment of its own so it can never be read as a view id, and the
// method is what separates a submission from a read ([[0023]] — the web host
// owns the URL scheme).
//
// A refusal answers 422: the payload arrived, was judged and was answered, and
// the body carries the code and the issues. That leaves 400 meaning what it
// already means here — the request could not be taken at all — so the client
// reads a status rather than sniffing a body. Anything the handler throws is a
// fault and falls through to a 500, which is a different thing again.
api.post('/:resource/actions/:action/:rowId?', async (c) => {
  const { resource, action, rowId } = c.req.param()

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    return c.json({ error: `Unknown resource "${resource}"` }, 404)
  }

  const definition = loaded.getAction(action)
  if (!definition) {
    return c.json({ error: `Unknown action "${resource}.${action}"` }, 404)
  }

  // The same judgement the view route makes: a row action invoked without a row
  // and a plain one invoked with one are both addresses that do not exist, and
  // neither is a payload that failed ([[0093]]).
  if (definition.needsRow !== (rowId !== undefined)) {
    return c.json({ error: `No address for "${resource}.${action}"` }, 404)
  }

  const payload = await c.req.json<unknown>().catch(() => undefined)
  if (payload === undefined) {
    return c.json({ error: 'Expected a JSON body.' }, 400)
  }

  const result = await definition.attempt(payload, rowId)
  return c.json(result, result.ok ? 200 : 422)
})

const server = new Hono()
server.route('/api', api)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
