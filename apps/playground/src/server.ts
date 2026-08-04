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
 * here, and the client is pointed at `/api` to match ([[0023]] — the web host
 * owns the URL scheme).
 */
const api = new Hono()

/**
 * Splits the address tail into its ordered values ([[0094]]): the segments
 * after `resource/view`, each URL-decoded. The host never interprets them —
 * the definition zips them against the declaration it holds.
 */
function tailOf(rest: string | undefined): string[] {
  if (rest === undefined || rest === '') {
    return []
  }
  return rest.split('/').map(decodeURIComponent)
}

// The manifest. Answered from the app alone: no resource is loaded.
api.get('/manifest', (c) => c.json(backlit.toManifest()))

// One action, invoked. The address is the resource's, with the action named
// under a segment of its own so it can never be read as a view name, and the
// method is what separates a submission from a read ([[0023]] — the web host
// owns the URL scheme). The params tail rides last, in declared order
// ([[0094]]).
//
// A failure answers 422: the payload arrived, was judged and was answered, and
// the body carries the code and the errors. That leaves 400 meaning what it
// already means here — the request could not be taken at all — so the client
// reads a status rather than sniffing a body. Anything the handler throws is
// unexpected and falls through to a 500, which is a different thing again.
api.post('/:resource/actions/:action/:tail{.*}?', async (c) => {
  const { resource, action } = c.req.param()
  const params = tailOf(c.req.param('tail'))

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    return c.json({ error: `Unknown resource "${resource}"` }, 404)
  }

  const definition = loaded.getAction(action)
  if (!definition) {
    return c.json({ error: `Unknown action "${resource}/${action}"` }, 404)
  }

  // The address is judged first: the tail's arity must match the declaration,
  // and a mismatch is an address that does not exist — never a payload that
  // failed ([[0094]]).
  if (definition.params.length !== params.length) {
    return c.json({ error: `No address for "${resource}/${action}"` }, 404)
  }

  const payload = await c.req.json<unknown>().catch(() => undefined)
  if (payload === undefined) {
    return c.json({ error: 'Expected a JSON body.' }, 400)
  }

  const response = await definition.attempt(payload, params)
  return c.json(response, response.ok ? 200 : 422)
})

// One view, addressed by resource, view name and the params tail ([[0094]]).
// This is the loadResource → getView → resolve chain, straight in the route.
// Loading the resource is where its module is first imported.
//
// The same address serves a partial. `X-Backlit-Zone` names one zone and the
// response is that zone's node instead of the whole view — a header rather than
// a distinct URL, so the address stays equal to the page's canonical state
// ([[0023]]). The arity check is the address judgement: a view reached with
// the wrong number of values is an address that does not exist.
api.get('/:resource/:view/:tail{.*}?', async (c) => {
  const { resource, view } = c.req.param()
  const params = tailOf(c.req.param('tail'))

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

  if (definition.params.length !== params.length) {
    const rest = params.length > 0 ? `/${params.join('/')}` : ''
    return c.json({ error: `No address "${resource}/${view}${rest}"` }, 404)
  }

  const zone = c.req.header('X-Backlit-Zone')
  if (zone) {
    const node = await definition.resolveZone(zone, params)

    // No zone in this view carries that name. A not-found rather than an
    // error: composition ran and simply had nothing to answer with.
    if (!node) {
      return c.json({ error: `Unknown zone "${zone}" in "${resource}/${view}"` }, 404)
    }

    return c.json(node)
  }

  return c.json(await definition.resolve(params))
})

const server = new Hono()
server.route('/api', api)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
