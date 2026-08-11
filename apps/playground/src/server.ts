import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import type { ErrorResponse } from '@backlit/contract'

import { app as backlit } from './app.ts'

/*
 * A thin Hono host over the Backlit app. Backlit ships no server: it exposes the
 * methods, and this host wires them to routes. Every route answers with a
 * protocol response and its status; the manifest is the one bare payload.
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

/**
 * The error response for an address the host judged missing ([[0107]]): one
 * code per segment that can miss, always status `404`.
 */
function notFound(code: string): ErrorResponse {
  return { kind: 'error', status: 404, code }
}

// The app returns the manifest without loading a resource.
api.get('/manifest', (c) => c.json(backlit.toManifest()))

// The action has its own URL segment. This prevents an action name from being
// read as a view name. The final URL segments contain the ordered args.
//
// A validation error returns status 422 with its code and errors. Status 400
// with `E_INVALID_BODY` means that the host could not read the request body
// ([[0107]]). An unexpected handler error returns status 500.
api.post('/:resource/actions/:action/:tail{.*}?', async (c) => {
  const { resource, action } = c.req.param()
  const args = tailOf(c.req.param('tail'))

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    const response = notFound('E_RESOURCE_NOT_FOUND')
    return c.json(response, response.status)
  }

  const definition = loaded.getAction(action)
  if (!definition) {
    const response = notFound('E_ACTION_NOT_FOUND')
    return c.json(response, response.status)
  }

  // The address is judged first: the tail's arity must match the declaration,
  // and a mismatch is an address that does not exist — never a payload that
  // failed ([[0094]]). It shares the unknown-action code because both are the
  // same answer: no such address ([[0107]]).
  if (definition.params.length !== args.length) {
    const response = notFound('E_ACTION_NOT_FOUND')
    return c.json(response, response.status)
  }

  const payload = await c.req.json<unknown>().catch(() => undefined)
  if (payload === undefined) {
    const response: ErrorResponse = { kind: 'error', status: 400, code: 'E_INVALID_BODY' }
    return c.json(response, response.status)
  }

  const response = await definition.attempt(payload, args)
  return c.json(response, response.status)
})

// One lookup, requested with a search query ([[0099]]). It sits under a segment of its
// own for the reason an action does: its name can never be read as a view's.
// This route must register before the view route — both are GETs, and to the
// view pattern `/customers/lookups/picker` reads as a view named "lookups".
//
// The search query is the complete request state, so it is in the URL. An
// absent one is the empty ask — a picker opened before typing — and the
// resolver returns a response for it too.
api.get('/:resource/lookups/:lookup', async (c) => {
  const { resource, lookup } = c.req.param()

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    const response = notFound('E_RESOURCE_NOT_FOUND')
    return c.json(response, response.status)
  }

  const definition = loaded.getLookup(lookup)
  if (!definition) {
    const response = notFound('E_LOOKUP_NOT_FOUND')
    return c.json(response, response.status)
  }

  const response = await definition.resolve(c.req.query('searchQuery') ?? '')
  return c.json(response, response.status)
})

// One view, addressed by resource, view name and the args tail ([[0094]]).
// This is the loadResource → getView → resolve chain, straight in the route.
// Loading the resource is where its module is first imported.
//
// The same address serves a partial. `X-Backlit-Zone` names one zone and the
// response contains that zone's node instead of the whole view — a header
// rather than a distinct URL, so the address stays equal to the page's
// canonical state ([[0023]]). The arity check is the address judgement: a view
// reached with the wrong number of values is an address that does not exist.
api.get('/:resource/:view/:tail{.*}?', async (c) => {
  const { resource, view } = c.req.param()
  const args = tailOf(c.req.param('tail'))

  const loaded = await backlit
    .loadResource(resource as Parameters<typeof backlit.loadResource>[0])
    .catch(() => null)

  if (!loaded) {
    const response = notFound('E_RESOURCE_NOT_FOUND')
    return c.json(response, response.status)
  }

  const definition = loaded.getView(view)
  if (!definition) {
    const response = notFound('E_VIEW_NOT_FOUND')
    return c.json(response, response.status)
  }

  // An address with the wrong arity does not exist, so it shares the
  // unknown-view code ([[0094]], [[0107]]).
  if (definition.params.length !== args.length) {
    const response = notFound('E_VIEW_NOT_FOUND')
    return c.json(response, response.status)
  }

  const zone = c.req.header('X-Backlit-Zone')
  if (zone) {
    const response = await definition.resolveZone(zone, args)
    return c.json(response, response.status)
  }

  const response = await definition.resolve(args)
  return c.json(response, response.status)
})

const server = new Hono()
server.route('/api', api)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
