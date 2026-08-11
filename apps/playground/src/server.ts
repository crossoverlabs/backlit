import { Hono } from 'hono'
import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'
import { serve } from '@hono/node-server'
import { HttpRequest } from '@backlit/sdk'
import type { ErrorResponse } from '@backlit/contract'

import { app as backlit } from './app.ts'

/*
 * A thin Hono host over the Backlit app ([[0101]], [[0109]]): each route
 * parses the address parts, builds the transport request, makes one app call,
 * and serializes the response with its status. The address checks and the
 * not-found responses live in the kernel; the manifest is the one bare
 * payload.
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
 * the kernel zips them against the declaration it finds.
 */
function tailOf(rest: string | undefined): string[] {
  if (rest === undefined || rest === '') {
    return []
  }
  return rest.split('/').map(decodeURIComponent)
}

/**
 * Builds the transport request from what Hono already parsed ([[0101]]).
 * Every accessor is lazy: nothing is read until a middleware asks.
 */
function toHttpRequest(c: Context): HttpRequest {
  return new HttpRequest({
    query: () => c.req.query(),
    headers: () => c.req.header(),
    cookies: () => getCookie(c),
    json: () => c.req.json(),
    formdata: () => c.req.formData(),
  })
}

// The app returns the manifest without loading a resource.
api.get('/manifest', (c) => c.json(backlit.toManifest()))

// The action has its own URL segment. This prevents an action name from being
// read as a view name. The final URL segments contain the ordered args.
//
// Reading the body stays here: the framework parses it, and a body it cannot
// read is the host's `E_INVALID_BODY` with status 400 ([[0107]]). Everything
// after that is one app call.
api.post('/:resource/actions/:action/:tail{.*}?', async (c) => {
  const payload = await c.req.json<unknown>().catch(() => undefined)
  if (payload === undefined) {
    const response: ErrorResponse = { kind: 'error', status: 400, code: 'E_INVALID_BODY' }
    return c.json(response, response.status)
  }

  const { resource, action } = c.req.param()
  const response = await backlit.handleAction(
    resource,
    action,
    payload,
    tailOf(c.req.param('tail')),
    { request: toHttpRequest(c) }
  )
  return c.json(response, response.status)
})

// One lookup, requested with a search query ([[0099]]). It sits under a segment
// of its own for the reason an action does: its name can never be read as a
// view's. This route must register before the view route — both are GETs, and
// to the view pattern `/customers/lookups/picker` reads as a view named
// "lookups".
//
// The search query is the complete request state, so it is in the URL. An
// absent one is the empty ask — a picker opened before typing — and the
// resolver returns a response for it too.
api.get('/:resource/lookups/:lookup', async (c) => {
  const { resource, lookup } = c.req.param()
  const response = await backlit.handleLookup(resource, lookup, c.req.query('searchQuery') ?? '', {
    request: toHttpRequest(c),
  })
  return c.json(response, response.status)
})

// One view, addressed by resource, view name and the args tail ([[0094]]).
//
// The same address serves a partial. `X-Backlit-Zone` names one zone and the
// response contains that zone's node instead of the whole view — a header
// rather than a distinct URL, so the address stays equal to the page's
// canonical state ([[0023]]).
api.get('/:resource/:view/:tail{.*}?', async (c) => {
  const { resource, view } = c.req.param()
  const args = tailOf(c.req.param('tail'))
  const zone = c.req.header('X-Backlit-Zone')
  const transport = { request: toHttpRequest(c) }

  const response = zone
    ? await backlit.renderZone(resource, view, zone, args, transport)
    : await backlit.renderView(resource, view, args, transport)

  return c.json(response, response.status)
})

const server = new Hono()
server.route('/api', api)

const port = 3000
serve({ fetch: server.fetch, port })
console.log(`Backlit playground API on http://localhost:${port}`)
